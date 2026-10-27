const files = import.meta.glob<string>("../assets/flags/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});

const map: Record<string, string> = {};
for (const path in files) {
  const code = path.split("/").pop()!.replace(".svg", "");
  map[code] = files[path];
}

export function flagUrl(code: string): string | undefined {
  return map[code];
}
