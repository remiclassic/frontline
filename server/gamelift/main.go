// One adapter supervises one Node process and one GameLift session.
package main

import (
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/amazon-gamelift/amazon-gamelift-servers-go-server-sdk/v5/model"
	"github.com/amazon-gamelift/amazon-gamelift-servers-go-server-sdk/v5/model/request"
	sdk "github.com/amazon-gamelift/amazon-gamelift-servers-go-server-sdk/v5/server"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/ssm"
	"net"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"syscall"
	"time"
)

// Suppress SDK wire traces, especially session credentials and headers.
type safeLog struct{}

func (safeLog) Debugf(string, ...any) {}
func (safeLog) Warnf(string, ...any)  { fmt.Println("GameLift SDK warning") }
func (safeLog) Errorf(string, ...any) { fmt.Println("GameLift SDK error") }

func bootConfig(role, usage string) ([]string, error) {
	req := request.NewGetFleetRoleCredentials()
	req.RoleArn = role
	req.RoleSessionName = "frontline-server"
	keys, err := sdk.GetFleetRoleCredentials(req)
	if err != nil {
		return nil, errors.New("fleet role unavailable")
	}
	client := ssm.New(ssm.Options{Region: "us-east-1", Credentials: credentials.NewStaticCredentialsProvider(keys.AccessKeyID, keys.SecretAccessKey, keys.SessionToken)})
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	name := "/frontline/live/config"
	decrypt := true
	res, err := client.GetParameter(ctx, &ssm.GetParameterInput{Name: &name, WithDecryption: &decrypt})
	if err != nil || res.Parameter == nil || res.Parameter.Value == nil {
		return nil, errors.New("fleet config unavailable")
	}
	var values map[string]string
	if json.Unmarshal([]byte(*res.Parameter.Value), &values) != nil {
		return nil, errors.New("invalid fleet config")
	}
	env := []string{"CF_USAGE_URL=" + usage, "CF_REALTIME_MODE=managed", "CF_SFU=1", "CF_ALLOW_AUTHENTICATED=1", "ENABLE_PRIVATE_PEERS=1", "CF_STAGE_GRANTS=10000", "AWS_REGION=us-east-1"}
	for _, k := range []string{"CF_USAGE_KEY", "CF_SFU_ID", "CF_SFU_SECRET", "CF_TURN_ID", "CF_TURN_SECRET", "COOP_WRITER"} {
		if values[k] == "" {
			return nil, errors.New("missing fleet setting " + k)
		}
		env = append(env, k+"="+values[k])
	}
	return env, nil
}

type gateway interface {
	accept(id, account, session string) error
	remove(id string) error
}
type aws struct{}

func (aws) accept(id, account, session string) error {
	lookup := request.NewDescribePlayerSessions()
	lookup.PlayerSessionID = id
	r, e := sdk.DescribePlayerSessions(lookup)
	if e != nil || len(r.PlayerSessions) != 1 {
		return errors.New("reservation unavailable")
	}
	p := r.PlayerSessions[0]
	if p.PlayerID != account || p.GameSessionID != session || p.PlayerSessionID != id {
		return errors.New("mismatch")
	}
	return sdk.AcceptPlayerSession(id)
}
func (aws) remove(id string) error { return sdk.RemovePlayerSession(id) }

type broker struct {
	sync.Mutex
	api                 gateway
	key, session, build string
	cap                 int
	seats               map[string]string
	heartbeat           atomic.Int64
	active, closing     atomic.Bool
	roster              atomic.Value
}

// MatchmakerData comes from GameLift. The game sees only one-way Captain hashes.
func assignments(data string) ([]string, error) {
	var match struct {
		Teams []struct {
			Name    string
			Players []struct{ PlayerID string }
		}
	}
	if json.Unmarshal([]byte(data), &match) != nil || len(match.Teams) != 2 {
		return nil, errors.New("expected two teams")
	}
	var roster []string
	seen := map[string]bool{}
	for _, team := range match.Teams {
		if len(team.Players) == 0 || len(team.Players) > 4 || len(team.Players) != len(match.Teams[0].Players) {
			return nil, errors.New("unbalanced teams")
		}
		for _, p := range team.Players {
			if _, err := hex.DecodeString(p.PlayerID); err != nil || len(p.PlayerID) != 64 || seen[p.PlayerID] {
				return nil, errors.New("invalid roster")
			}
			seen[p.PlayerID] = true
			roster = append(roster, p.PlayerID)
		}
	}
	return roster, nil
}

type command struct{ ID, Account string }

func (b *broker) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != "POST" || subtle.ConstantTimeCompare([]byte(r.Header.Get("Authorization")), []byte("Bearer "+b.key)) != 1 {
		w.WriteHeader(403)
		return
	}
	if r.URL.Path == "/pulse" {
		b.heartbeat.Store(time.Now().Unix())
		json.NewEncoder(w).Encode(map[string]any{"active": b.active.Load(), "closing": b.closing.Load(), "roster": b.roster.Load()})
		return
	}
	var c command
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&c) != nil || c.ID == "" || c.Account == "" {
		w.WriteHeader(400)
		return
	}
	b.Lock()
	defer b.Unlock()
	switch r.URL.Path {
	case "/accept":
		if !b.active.Load() || b.closing.Load() {
			w.WriteHeader(503)
			return
		}
		if b.seats[c.Account] != c.ID {
			if b.seats[c.Account] != "" || len(b.seats) >= b.cap || b.api.accept(c.ID, c.Account, b.session) != nil {
				w.WriteHeader(409)
				return
			}
			b.seats[c.Account] = c.ID
		}
	case "/release":
		if b.seats[c.Account] == c.ID {
			if b.api.remove(c.ID) != nil {
				w.WriteHeader(503)
				return
			}
			delete(b.seats, c.Account)
		}
	default:
		w.WriteHeader(404)
		return
	}
	w.WriteHeader(204)
}
func (b *broker) healthy() bool {
	return !b.closing.Load() && time.Now().Unix()-b.heartbeat.Load() < 12
}

// GameLift sends its first health check immediately after ProcessReady.
// Wait for the listener instead of reporting a failed check during TLS setup.
func initialHealth(ready, aborted <-chan struct{}, healthy func() bool) bool {
	select {
	case <-ready:
		return healthy()
	default:
	}
	timer := time.NewTimer(35 * time.Second)
	defer timer.Stop()
	select {
	case <-ready:
		return healthy()
	case <-aborted:
		return false
	case <-timer.C:
		return false
	}
}

// Only the staging invocation accepts a fourth argument, e.g. qa-16.
// The production invocation always uses its existing eight-seat limit.
func sessionLimit(args []string) (int, error) {
	if len(args) != 4 {
		return 8, nil
	}
	switch args[3] {
	case "qa-4", "qa-8", "qa-12", "qa-16", "qa-24", "qa-32", "qa-48", "qa-64", "qa-80", "qa-100":
		return strconv.Atoi(args[3][3:])
	}
	return 0, errors.New("invalid isolated session size")
}
func run() error {
	limit, err := sessionLimit(os.Args)
	if err != nil {
		return err
	}
	port, err := strconv.Atoi(os.Getenv("PORT"))
	if err != nil || port < 7400 || port > 7407 {
		return errors.New("invalid port")
	}
	if os.Getenv("FLEET_BUILD") == "" {
		return errors.New("build required")
	}
	sdk.SetLoggerInterface(safeLog{})
	if err = sdk.InitSDKFromEnvironment(); err != nil {
		return errors.New("SDK initialization failed")
	}
	defer sdk.Destroy()
	ln, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		return err
	}
	key := make([]byte, 32)
	if _, err = rand.Read(key); err != nil {
		return err
	}
	b := &broker{key: hex.EncodeToString(key), api: aws{}, seats: map[string]string{}, build: os.Getenv("FLEET_BUILD")}
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	defer signal.Stop(stop)
	terminate := func() {
		b.closing.Store(true)
		select {
		case stop <- syscall.SIGTERM:
		default:
		}
	}
	// SDK 5.6.1 requires ProcessReady before GetComputeCertificate.
	// Hold early placements until Node has bound TLS and issued its first pulse.
	ready := make(chan struct{})
	aborted := make(chan struct{})
	start := func(s model.GameSession) {
		select {
		case <-ready:
		case <-aborted:
			return
		case <-time.After(40 * time.Second):
			terminate()
			return
		}
		b.Lock()
		defer b.Unlock()
		if s.GameSessionID == "" || s.MaximumPlayerSessionCount < 1 || s.MaximumPlayerSessionCount > limit || s.GameProperties["build"] != b.build || b.session != "" || !b.healthy() {
			terminate()
			return
		}
		if s.GameProperties["workload"] == "battlefield" {
			roster, err := assignments(s.MatchmakerData)
			if err != nil || len(roster) > s.MaximumPlayerSessionCount {
				terminate()
				return
			}
			b.roster.Store(roster)
		}
		b.session = s.GameSessionID
		b.cap = s.MaximumPlayerSessionCount
		if sdk.ActivateGameSession() != nil {
			terminate()
			return
		}
		b.active.Store(true)
	}
	if sdk.ProcessReady(sdk.ProcessParameters{Port: port, OnHealthCheck: func() bool {
		return initialHealth(ready, aborted, b.healthy)
	}, OnProcessTerminate: terminate,
		OnStartGameSession: start, OnUpdateGameSession: func(model.UpdateGameSession) {}}) != nil {
		return errors.New("registration failed")
	}
	defer sdk.ProcessEnding()
	defer close(aborted)
	cert, err := sdk.GetComputeCertificate()
	if err != nil {
		return errors.New("TLS certificate unavailable")
	}
	svc := http.Server{Handler: b, ReadHeaderTimeout: 3 * time.Second, ReadTimeout: 5 * time.Second, IdleTimeout: 10 * time.Second}
	defer svc.Close()
	go svc.Serve(ln)
	cmd := exec.Command("node", "index.mjs")
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr
	for _, v := range os.Environ() {
		if !strings.HasPrefix(v, "LARGE_MATCH_CAP=") && !strings.HasPrefix(v, "FLEET_TEST_CAP=") && !strings.HasPrefix(v, "GAMELIFT_") && !strings.HasPrefix(v, "AWS_SECRET_") && !strings.HasPrefix(v, "AWS_ACCESS_") && !strings.HasPrefix(v, "AWS_SESSION_") {
			cmd.Env = append(cmd.Env, v)
		}
	}
	cmd.Env = append(cmd.Env, "FLEET_TEST_CAP="+strconv.Itoa(limit), "LARGE_MATCH_CAP="+strconv.Itoa(limit), "FLEET_BROKER=http://"+ln.Addr().String(), "FLEET_KEY="+b.key, "FLEET_CERT="+cert.CertificatePath, "BIND_HOST=0.0.0.0")
	if len(os.Args) == 5 {
		production, err := bootConfig(os.Args[4], os.Args[3])
		if err != nil {
			return err
		}
		cmd.Env = append(cmd.Env, production...)
	}
	if err = cmd.Start(); err != nil {
		return err
	}
	done := make(chan struct{})
	go func() { cmd.Wait(); close(done) }()
	defer func() {
		b.closing.Store(true)
		cmd.Process.Signal(syscall.SIGTERM)
		select {
		case <-done:
		case <-time.After(12 * time.Second):
			cmd.Process.Kill()
			<-done
		}
	}()
	deadline := time.Now().Add(25 * time.Second)
	for !b.healthy() {
		select {
		case <-done:
			return errors.New("Node failed to boot")
		case <-time.After(100 * time.Millisecond):
		}
		if time.Now().After(deadline) {
			return errors.New("readiness timeout")
		}
	}
	close(ready)
	fmt.Println("GameLift process ready")
	watch := time.NewTicker(5 * time.Second)
	defer watch.Stop()
	emptySince := time.Now()
	for {
		select {
		case <-done:
			return errors.New("game exited")
		case <-stop:
			return nil
		case <-watch.C:
			if !b.healthy() {
				return errors.New("heartbeat lost")
			}
			b.Lock()
			empty := len(b.seats) == 0
			b.Unlock()
			if !b.active.Load() || !empty {
				emptySince = time.Now()
			}
			if time.Since(emptySince) > 3*time.Minute {
				return nil
			}
		}
	}
}
func main() {
	if len(os.Args) >= 3 && len(os.Args) <= 5 {
		os.Setenv("FLEET_BUILD", os.Args[2])
	}
	if len(os.Args) >= 2 {
		os.Setenv("PORT", os.Args[1])
	}
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
