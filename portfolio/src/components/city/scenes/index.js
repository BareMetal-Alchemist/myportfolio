// The interior scenes, each placed at its district origin.
import aiLab from "./aiLab";
import logRefinery from "./logRefinery";
import foundry from "./foundry";
import arena from "./arena";
import consoleLab from "./consoleLab";
import gridControl from "./gridControl";
import train from "./train";
import shop from "./shop";
import classroom from "./classroom";
import nightWalk from "./nightWalk";
import aboutNews from "./aboutNews";
import focusHolos from "./focusHolos";
import skillTree from "./skillTree";

export default function buildScenes(K, DX) {
  aiLab(K, DX(2));
  logRefinery(K, DX(3));
  foundry(K, DX(4));
  arena(K, DX(5));
  consoleLab(K, DX(6));
  gridControl(K, DX(7));
  train(K, DX(8));
  shop(K, DX(9));
  classroom(K, DX(11));
  nightWalk(K, DX(12));
  // text in the world
  aboutNews(K, DX(1), 8.4);
  focusHolos(K, DX);
  skillTree(K, DX(10));
}
