export const BOARD_BG_CSS: Record<string, string> = {
  blue: "#0079BF",
  orange: "#D29034",
  green: "#519839",
  red: "#B04632",
  purple: "#89609E",
  pink: "#CD5A91",
  lime: "#4BBF6B",
  sky: "#00AECC",
  grey: "#838C91",
  "grad-sunset": "linear-gradient(135deg,#FF8A65 0%,#E53935 55%,#8E24AA 100%)",
  "grad-ocean": "linear-gradient(135deg,#00B4DB 0%,#0083B0 60%,#0F2B46 100%)",
  "grad-forest": "linear-gradient(135deg,#11998E 0%,#38EF7D 100%)",
  "grad-dusk": "linear-gradient(135deg,#2B5876 0%,#4E4376 100%)",
  "grad-peach": "linear-gradient(135deg,#FFDEE9 0%,#B5FFFC 100%)",
};

export const LABEL_CSS: Record<string, string> = {
  green: "#61BD4F",
  yellow: "#F2D600",
  orange: "#FF9F1A",
  red: "#EB5A46",
  purple: "#C377E0",
  blue: "#0079BF",
  sky: "#00C2E0",
  lime: "#51E898",
  pink: "#FF78CB",
  black: "#172B4D",
};

export function dueState(card: { dueDate?: string | Date | null; dueComplete?: boolean }): "none" | "done" | "overdue" | "due-soon" | "upcoming" {
  if (!card.dueDate) return "none";
  if (card.dueComplete) return "done";
  const due = new Date(card.dueDate as string).getTime();
  const now = Date.now();
  if (due < now) return "overdue";
  if (due - now < 24 * 60 * 60 * 1000) return "due-soon";
  return "upcoming";
}
