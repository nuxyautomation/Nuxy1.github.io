// (NUXY host, 2026-12) The Graphite fragment shader is the workbench's 28 KB "every effect present, gated by its
// uniform" shader. On Windows (ANGLE -> Direct3D) and on software GPUs its compile blocks the page long enough for
// the browser's watchdog to kill it (measured 2026-12-01: the page crashed at 30-60 s, compile alone). This preset
// switches every optional effect off through its int uniforms, so each int uniform is turned into a constant of
// the SAME value: the shader text is otherwise untouched, the pixels are identical, and the compiler can drop the
// branches that can never run. Float, vector and sampler uniforms stay uniforms and are set as the prompt says.
export function specialise(frag: string, uniforms: [string, string, number | number[]][]): string {
  const ints = new Map(uniforms.filter(([, type]) => type === "int").map(([name, , value]) => [name, value as number]));
  return frag.replace(/uniform\s+int\s+(u_\w+)\s*;/g, (line, name: string) =>
    ints.has(name) ? `const int ${name} = ${ints.get(name)};` : line,
  );
}
