# Frontline GameLift QA infrastructure

Generate a CloudFormation template from the repository root. These commands run locally and require no AWS credentials. The last command requires cfn-lint.

```sh
node --test server/gamelift/infra/qa.test.mjs
node server/gamelift/infra/qa.mjs > qa.json
cfn-lint -r us-east-1 -t qa.json
```

Every resource and output requires both `ApprovePaidQA=yes` and `us-east-1`. The default creates no resources. Changing either gate on an existing stack can **delete resources**. The separate `Admission=closed` default prevents new allocations while the paid instance continues running.

## Before a paid trial

1. Obtain approval for a specific time window, price estimate and cleanup owner. Verify the current [GameLift price and transfer terms](https://aws.amazon.com/gamelift/servers/pricing/) for c6i.large and us-east-1, regional availability, service quotas, and account limits. Budget for GameLift, S3, API Gateway, Lambda, logs, alarms, Budgets, notifications and transfer. Reserve at least four Lambda concurrency slots above the account's required unreserved capacity.
2. Prepare two private S3 objects from `server/gamelift/package.py` in the same account and region. Set `ArtifactBucket`, `ServerZip` and `AllocatorZip` to the existing bucket name and two distinct immutable keys ending in .zip. Use unique release paths and S3-managed encryption. The build reader can only read the designated Linux archive. Keep all sensitive credentials out of both archives.
3. Pin `FleetBuild` to the identifier used by the game client. The [GameLift Build](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-gamelift-build.html) specifies Amazon Linux 2023 and Go server SDK 5.6.1. The allocator, direct Warcamp sessions, FlexMatch placements and server process parameters must all agree. Replace build names and object keys together on updates.
4. Set `PublicKey` to the Frontline Supabase **publishable** key only. Set `QaOwners` to comma-separated lowercase account UUIDs without spaces. Wildcards are rejected. `QaCidr` restricts direct TLS ingress to a single IPv4 network, preferably the testers' /32. Only the official HTTPS game origin is allowed by browser CORS. The API is internet reachable. Authentication and Captain ownership are checked in the allocator. No client receives AWS credentials.
5. Supply a monitored `AlertEmail`. Review a CloudFormation change set with IAM capability in an isolated QA account. The Lambda role allows eight regional GameLift session and matchmaking operations and log writes. GameLift API permissions use a regional wildcard resource scope. The handler pins the fleet, queue configuration and build. No fleet resizing permission is granted to the allocator.

## Staging checks

Keep admission closed until the operator confirms email subscription, budget creation, fleet health, certificate availability, network allowlist and build identity. [Fleet settings](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-gamelift-fleet.html) cap the fleet at one instance. Two processes are configured by default, one per port starting at TCP 7400. ProcessCount supports 1 through 8 for controlled tests. This does not establish that eight simulations fit one instance.

After authorization, test the `AllocatorUrl` output with two authenticated browsers on the approved network. Verify a direct Warcamp join, a FlexMatch ticket, cancellation, status polling and a completed placement. FlexMatch creates balanced red and blue teams with one to four players each. Confirm both browsers receive the expected regional certificate, enter the same simulation and recover from a dropped connection. Check that wrong builds and unlisted accounts are rejected. Static checks cannot validate service-side rule syntax, GameLift installation, player admission or gameplay.

## Cost and shutdown

The monthly budget sends **account-wide** actual cost alerts above $5, $25 and $30 USD, excluding credits and refunds. These are milestones against the proposed $30 total. They do not isolate GameLift from other AWS charges. [Budget notifications can lag](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html) and do not stop the fleet. CloudWatch alarms report Lambda errors, throttling, API failures, zero active server processes and more than one active fleet instance. Check for missing [GameLift metrics](https://docs.aws.amazon.com/gameliftservers/latest/developerguide/monitoring-cloudwatch.html) separately.

At the end of the authorized window close admission, disconnect test sessions and delete the QA stack after checking its resources. Verify fleet deletion, billing and any privately uploaded artifacts that remain outside the stack. A replacement stack or simultaneous fleet replacement can temporarily incur charges for multiple instances. Keep the existing Fly deployment available until real AWS playtests are complete.
