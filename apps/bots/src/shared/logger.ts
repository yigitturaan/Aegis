const COLORS: Record<string, string> = {
  honest: "\x1b[32m",  // green
  liar: "\x1b[31m",    // red
  yield: "\x1b[34m",   // blue
  manip: "\x1b[33m",   // yellow
  seed: "\x1b[36m",    // cyan
};
const RESET = "\x1b[0m";

export function createLogger(name: string) {
  const color = COLORS[name] || "";
  const prefix = `${color}[${name.toUpperCase()}]${RESET}`;

  return {
    info: (msg: string, data?: any) => {
      const ts = new Date().toISOString().slice(11, 19);
      const extra = data ? ` ${JSON.stringify(data)}` : "";
      console.log(`${ts} ${prefix} ${msg}${extra}`);
    },
    success: (msg: string, data?: any) => {
      const ts = new Date().toISOString().slice(11, 19);
      const extra = data ? ` ${JSON.stringify(data)}` : "";
      console.log(`${ts} ${prefix} \x1b[32m✓\x1b[0m ${msg}${extra}`);
    },
    error: (msg: string, data?: any) => {
      const ts = new Date().toISOString().slice(11, 19);
      const extra = data ? ` ${JSON.stringify(data)}` : "";
      console.error(`${ts} ${prefix} \x1b[31m✗\x1b[0m ${msg}${extra}`);
    },
    warn: (msg: string, data?: any) => {
      const ts = new Date().toISOString().slice(11, 19);
      const extra = data ? ` ${JSON.stringify(data)}` : "";
      console.log(`${ts} ${prefix} \x1b[33m⚠\x1b[0m ${msg}${extra}`);
    },
  };
}
