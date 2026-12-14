import React, { useEffect, useState } from "react";
import ForgeReconciler, {
  Text, Heading, Stack, Inline, Badge, Button, TextArea, SectionMessage,
} from "@forge/react";
import { invoke } from "@forge/bridge";

const App = () => {
  const [data, setData] = useState(null);
  const [showBrief, setShowBrief] = useState(false);

  useEffect(() => { invoke("getAnalysis").then(setData); }, []);

  if (!data) return <Text>Reading team context…</Text>;
  if (data.error) return <SectionMessage appearance="warning"><Text>{data.error}</Text></SectionMessage>;

  const a = data.analysis;
  const tone = a.grade === "HANDOFF-READY" ? "added" : a.grade === "RISKY" ? "inprogress" : "removed";

  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <Heading size="large">{a.score}/100</Heading>
        <Badge appearance={tone}>{a.grade}</Badge>
      </Inline>
      <Text>
        {a.key} · {a.status} · Owner: {a.owner || "unassigned"}
        {a.staleDays !== null ? ` · touched ${a.staleDays}d ago` : ""}
      </Text>
      {a.checks.map((c) => (
        <Inline key={c.key} space="space.100">
          <Badge appearance={c.ok ? "added" : "removed"}>{c.ok ? "✓" : "✗"}</Badge>
          <Text>{c.label} ({c.weight} pts)</Text>
        </Inline>
      ))}
      {a.missing.length > 0 && (
        <SectionMessage appearance="warning" title="Fix before handoff">
          {a.missing.map((m) => <Text key={m.key}>• {m.fix}</Text>)}
        </SectionMessage>
      )}
      <Button appearance="primary" onClick={() => setShowBrief(!showBrief)}>
        {showBrief ? "Hide handoff brief" : "Generate handoff brief"}
      </Button>
      {showBrief && <TextArea value={data.brief} isReadOnly />}
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
