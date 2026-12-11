// @/colors/paths.ts
// the colors a path can be. paths save the hex code itself, so changing one here only
// changes what new paths can pick. existing paths keep the color they were saved with
export const PATH_COLORS = [
  '#589B72', // green
  '#40BAFF', // blue
  '#FF8B77', // red
  '#F9E282', // yellow
  '#FFB456', // orange
  '#FF90AB', // pink
  '#AEBEFF', // purple
  '#9DB0A3', // gray
] as const;

// what a new path starts on
export const DEFAULT_PATH_COLOR = PATH_COLORS[0];
