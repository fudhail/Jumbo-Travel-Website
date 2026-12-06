import type { ReactNode } from "react";
import type { FieldOptions } from "./EditorField";

type Props = { field: (key: string, label: string, options?: FieldOptions) => ReactNode; categories: string[] };

export function PackageFields({ field, categories }: Props) {
  return <div className="package-fields">
    <section className="form-section" aria-labelledby="trip-basics">
      <h3 id="trip-basics">More trip details</h3>
      <p>Edit the card above, then choose a holiday type and add a description.</p>
      <div className="fields">
        {field('category', 'Holiday type', { required: true, choices: categories, placeholder: 'Choose or enter a type' })}
      </div>
    </section>
    <section className="form-section" aria-labelledby="trip-description">
      <h3 id="trip-description">About the trip</h3>
      <div className="fields">{field('description', 'Description', { multiline: true, required: true, placeholder: 'Describe the trip, highlights and what is included.' })}</div>
    </section>
    <details className="extra-details">
      <summary>Extra details <span>Full inclusions and booking notes</span></summary>
      <div className="fields">
        {field('inclusions', 'What is included?', { multiline: true, hint: 'One item per line, such as Hotel or Airport transfers.' })}
        {field('variants', 'Package options', { multiline: true, placeholder: 'Other durations, hotels or prices' })}
        {field('context', 'Booking note', { multiline: true, hint: 'Shown in the enquiry panel. Leave blank to use the standard contact note.' })}
      </div>
    </details>
  </div>;
}
