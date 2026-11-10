import { Badge, Btn, Card, CardTitle, PageHeader } from "@kirocrew/app-sdk/ui";

// Placeholder: the real target repo name will come from the diagnosis run.
const TARGET_REPO_PLACEHOLDER = "<target-repo>";

const AXES = ["Requirements", "Conventions", "Harness"] as const;

// TODO: wire to the Gateway approveAction(slot, task) API once treatments exist.
// (Needs the matching permissions.api / permissions.sessionApproval in app.json.)
function handleApprove(): void {
  // inert placeholder
}

// TODO: wire to the Gateway rejectAction(slot, task) API once treatments exist.
function handleReject(): void {
  // inert placeholder
}

export default function WallDoctor() {
  return (
    <>
      <PageHeader
        title="AI-DLC Wall Doctor"
        subtitle={`Target repo: ${TARGET_REPO_PLACEHOLDER}`}
      />
      <div className="px-6 pb-8 overflow-y-auto flex-1 min-h-0">
        <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(240px,1fr))] mb-6">
          {AXES.map((axis) => (
            <Card key={axis}>
              <CardTitle>{axis}</CardTitle>
              {/* TODO: per-axis findings with evidence */}
              <p className="text-sm text-muted">No diagnosis yet.</p>
            </Card>
          ))}
        </div>

        <Card>
          <CardTitle>Harness evaluation</CardTitle>
          {/* TODO: per-axis scores */}
          <p className="text-sm text-muted">
            Per-axis scores: not evaluated yet.
          </p>
          {/* TODO: adoption verdict */}
          <p className="text-sm text-muted">
            Adoption verdict: <Badge>pending</Badge>
          </p>
        </Card>

        <div className="flex gap-2 mt-6">
          {/* Disabled until there is a proposed treatment to decide on. */}
          <Btn onClick={handleApprove} disabled>
            Approve
          </Btn>
          <Btn onClick={handleReject} disabled>
            Reject
          </Btn>
        </div>
      </div>
    </>
  );
}
