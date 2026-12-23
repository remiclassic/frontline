package main

import (
	"net/http/httptest"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

type fake struct{ accepted, removed atomic.Int32 }

func TestEarlyHealthWaitsForListener(t *testing.T) {
	ready, aborted := make(chan struct{}), make(chan struct{})
	answer := make(chan bool, 1)
	go func() { answer <- initialHealth(ready, aborted, func() bool { return true }) }()
	select {
	case <-answer:
		t.Fatal("answered before listener")
	case <-time.After(20 * time.Millisecond):
	}
	close(ready)
	if !<-answer || initialHealth(ready, aborted, func() bool { return false }) {
		t.Fatal("listener health ignored")
	}
	close(aborted)
	if initialHealth(make(chan struct{}), aborted, func() bool { return true }) {
		t.Fatal("aborted startup accepted")
	}
}

func (f *fake) accept(id, account, s string) error { f.accepted.Add(1); return nil }
func (f *fake) remove(id string) error             { f.removed.Add(1); return nil }
func TestAssignment(t *testing.T) {
	a, b := strings.Repeat("1", 64), strings.Repeat("2", 64)
	s := `{"teams":[{"name":"red","players":[{"playerId":"` + a + `"}]},{"name":"blue","players":[{"playerId":"` + b + `"}]}]}`
	seats, err := assignments(s)
	if err != nil || len(seats) != 2 || seats[0] != a || seats[1] != b {
		t.Fatal("roster")
	}
	for _, bad := range []string{"", strings.Replace(s, b, a, 1), strings.Replace(s, b, "unknown", 1)} {
		if _, err := assignments(bad); err == nil {
			t.Fatal("bad assignment admitted")
		}
	}
}
func TestSeats(t *testing.T) {
	api := &fake{}
	b := &broker{api: api, session: "s", key: "private", cap: 1, seats: map[string]string{}}
	send := func(path, token, body string) int {
		r := httptest.NewRequest("POST", path, strings.NewReader(body))
		r.Header.Set("Authorization", "Bearer "+token)
		w := httptest.NewRecorder()
		b.ServeHTTP(w, r)
		return w.Code
	}
	a := `{"id":"one","account":"a"}`
	other := `{"id":"two","account":"b"}`
	if b.healthy() || send("/pulse", "wrong", "") != 403 || send("/accept", "private", a) != 503 {
		t.Fatal("failed closed")
	}
	send("/pulse", "private", "")
	if !b.healthy() {
		t.Fatal("pulse")
	}
	b.active.Store(true)
	var wg sync.WaitGroup
	for i := 0; i < 20; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if send("/accept", "private", a) != 204 {
				t.Error("retry")
			}
		}()
	}
	wg.Wait()
	if api.accepted.Load() != 1 || send("/accept", "private", other) != 409 {
		t.Fatal("capacity")
	}
	send("/release", "private", a)
	send("/release", "private", a)
	if api.removed.Load() != 1 || send("/accept", "private", other) != 204 {
		t.Fatal("release")
	}
	b.heartbeat.Store(time.Now().Unix() - 20)
	if b.healthy() {
		t.Fatal("stale")
	}
	b.closing.Store(true)
	if send("/accept", "private", other) != 503 {
		t.Fatal("drain")
	}
}
func TestIsolatedCapacity(t *testing.T) {
	for _, tier := range []string{"4", "8", "12", "16", "24", "32", "48", "64", "80", "100"} {
		got, err := sessionLimit([]string{"bin", "7400", "test", "qa-" + tier})
		if err != nil || strconv.Itoa(got) != tier {
			t.Fatal(tier)
		}
	}
	if _, err := sessionLimit([]string{"bin", "7400", "test", "qa-101"}); err == nil {
		t.Fatal("bad tier")
	}
	if got, _ := sessionLimit([]string{"bin", "7400", "live", "qa-100", "config"}); got != 8 {
		t.Fatal("production cap")
	}
}
