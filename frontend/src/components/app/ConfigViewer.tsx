export default function ConfigViewer({ config }: { config: string }) {
  return <pre className="overflow-x-auto rounded-md border border-border bg-muted p-3 font-mono text-xs">{config}</pre>;
}
