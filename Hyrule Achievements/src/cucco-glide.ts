import type { ActorInfo } from "longshot";

export type CuccoRoute = "waiting" | "takeoff" | "glide" | "gap" | "landed";

// Child Gerudo Valley, from the upper bank at (13, 97, 19) to the chest shelf.
// Bounds follow the authored bank and the isolated collision and landing trace.
export function cuccoRoute(route: CuccoRoute, link: Pick<ActorInfo, "position" | "onGround" | "behaviour">): CuccoRoute {
  const { position, onGround, behaviour } = link;
  if (!position || onGround === null) return "waiting";

  const { x, y, z } = position;
  const launch = x >= 11 && x <= 14 && y >= 96 && y <= 98 && z >= 17 && z <= 21;
  if (onGround) {
    const shelf = x >= -10 && x <= -5 && y >= 89.8 && y <= 91.1 && z >= 24 && z <= 28;
    if (route === "gap" && shelf) return "landed";
    return launch ? "takeoff" : "waiting";
  }
  if (route === "takeoff") {
    if (!launch) return "waiting";
    return behaviour === "AnimalGlide" ? "glide" : route;
  }
  if (behaviour !== "AnimalGlide") return "waiting";
  if (route === "glide" && x >= 0 && x <= 4 && y > 91 && z >= 21 && z <= 26) return "gap";
  return route;
}
