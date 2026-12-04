import { cp, rm } from "node:fs/promises";

const source = new URL("../dist/client/", import.meta.url);
const destination = new URL(
    "../../../public/experiments/room/",
    import.meta.url
);

// Replace only this experiment's generated files; leave the rest of the site alone.
await rm(destination, { recursive: true, force: true });
await cp(source, destination, { recursive: true });
console.log("二维实验已放入个人网站静态目录。");
