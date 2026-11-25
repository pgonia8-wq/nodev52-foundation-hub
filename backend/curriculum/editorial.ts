export type EditorialStatus = "draft" | "in_review" | "approved" | "published" | "retired";
export const editorialTransitions: Record<EditorialStatus, readonly EditorialStatus[]> = {
  draft: ["in_review", "published", "retired"],
  in_review: ["draft", "approved", "published"],
  approved: ["published", "retired"],
  published: ["retired"],
  retired: [],
};
export const statusLabels: Record<EditorialStatus, string> = { draft: "Borrador", in_review: "En revisión", approved: "Aprobada", published: "Publicada", retired: "Retirada" };