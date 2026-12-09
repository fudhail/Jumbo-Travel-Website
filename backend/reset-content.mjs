import { resolve, relative, isAbsolute } from "node:path";
import { getConfig } from "./server/config.mjs";
import { openStore } from "./server/store.mjs";
import { cleanDraft, cleanCategories } from "./server/content.mjs";
import { cleanDestination } from "./server/destinations.mjs";
import { seedPackages, categories } from "../src/data/packages.ts";
import { films } from "../src/data/films.ts";
import { destinations } from "../src/data/destinations.ts";

if (!process.argv.includes("--confirm-reset")) throw new Error("Run with --confirm-reset to replace website content with published defaults.");
const config = getConfig();
const workspace = resolve(process.cwd());
const path = relative(workspace, resolve(config.dbPath));
if (path.startsWith("..") || isAbsolute(path)) throw new Error("The configured database is outside this workspace; reset was not performed.");
const packages = seedPackages.map(({id,...fields}) => cleanDraft("packages",fields,id,true));
const videos = films.map(({id,...fields}) => cleanDraft("videos",fields,id,true));
const places = destinations.map(item => cleanDestination(item,item.id,true));
const packageIds = new Set(packages.map(item=>item.id));
if (places.some(item=>!packageIds.has(item.packageId))) throw new Error("A default destination has no matching default holiday.");
const store = openStore(config.dbPath);
try {
  store.resetWebsiteContent({packages,videos,destinations:places,categories:cleanCategories(categories.filter(name=>name!=="All")),videoFeedMode:"both"});
  const content=store.listPublic();
  console.log(JSON.stringify({publishedPackages:content.packages.length,publishedStories:content.videos.length,publishedDestinations:content.destinations.length,categories:store.getCategories([]),reset:"Website content and settings only"}));
} finally { store.close(); }
