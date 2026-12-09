import type { ReactNode } from "react";
import type { FieldOptions } from "./EditorField";

type Props = {
  field: (key: string, label: string, options?: FieldOptions) => ReactNode;
  categories: string[];
};

export function PackageFields({ field, categories }: Props) {
  return (
    <div className="package-fields">
      <section className="form-section" aria-labelledby="trip-basics">
        <div className="section-header-inline">
          <div>
            <h3 id="trip-basics">Package essentials</h3>
            <p>Core details shown on the holiday card and filters.</p>
          </div>
        </div>
        <div className="fields">
          {field("title", "Package name", { required: true, wide: true, placeholder: "e.g. Georgia Winter Escape" })}
          {field("destination", "Destination", { required: true, placeholder: "e.g. Georgia" })}
          {field("duration", "Duration", { required: true, placeholder: "e.g. 3 nights / 4 days" })}
          {field("price", "Starting price", { placeholder: "e.g. From KWD 110 per person" })}
          {field("badge", "Card badge", { placeholder: "Defaults to holiday type" })}
          {field("category", "Holiday type", { required: true, choices: categories, placeholder: "Choose a type above or enter a custom one" })}
          {field("image", "Cover image", { media: "image", required: true, hint: "Use a landscape photo of this destination (16:9 recommended)." })}
        </div>
      </section>

      <section className="form-section" aria-labelledby="trip-description">
        <div className="section-header-inline">
          <div>
            <h3 id="trip-description">Story &amp; highlights</h3>
            <p>Shown on the card chips and inside the customer enquiry view.</p>
          </div>
        </div>
        <div className="fields">
          {field("description", "Description", {
            multiline: true,
            required: true,
            placeholder: "Describe the trip, atmosphere, and what makes it memorable.",
          })}
          {field("inclusions", "What is included", {
            tags: true,
            placeholder: "Add an inclusion (e.g. 4-star accommodation)",
            hint: "First 2 items appear as chips on the website card; all items appear in the enquiry modal. Press Enter or Add to include each item.",
          })}
        </div>
      </section>

      <details className="extra-details">
        <summary>
          Extra options &amp; booking notes
          <span>Additional durations, hotel tiers, and custom enquiry note</span>
        </summary>
        <div className="fields">
          {field("variants", "Package options", {
            multiline: true,
            placeholder: "e.g. 3 nights / 4 days from KWD 110 · 4 nights / 5 days from KWD 135",
          })}
          {field("context", "Booking note", {
            multiline: true,
            hint: "Shown at the bottom of the enquiry summary. Leave blank for the standard team contact note.",
          })}
        </div>
      </details>
    </div>
  );
}
