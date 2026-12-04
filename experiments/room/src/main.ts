import { Experiment } from "./app";
import "./styles.css";

const root = document.querySelector<HTMLElement>("#app");
if (root) new Experiment(root).mount();
