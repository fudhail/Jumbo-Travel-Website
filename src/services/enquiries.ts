import type { Enquiry, TravelPackage } from "../types/travel";

export type EnquirySubmission = Enquiry & {
  submissionId: string;
  packageId: string;
};

export async function saveEnquiry(
  item: TravelPackage,
  values: Enquiry,
  submissionId: string,
): Promise<{ id: string; reference: string }> {
  const payload: EnquirySubmission = {
    submissionId,
    packageId: item.id,
    ...values,
  };
  const response = await fetch("/api/enquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      result && typeof result === "object" && "error" in result && typeof result.error === "string"
        ? result.error
        : "We could not save your enquiry. Please try again.";
    throw new Error(message);
  }
  if (
    !result || typeof result !== "object" ||
    !("id" in result) || typeof result.id !== "string" ||
    !("reference" in result) || typeof result.reference !== "string"
  ) throw new Error("We could not confirm that your enquiry was saved. Please try again.");
  return { id: result.id, reference: result.reference };
}
