process.env.BCKSTAGE_FORCE_DEMO = "1";
process.argv = process.argv.filter((a) => a !== "--live");
await import("./eval");
export {};
