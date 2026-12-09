import { WHATSAPP } from "../../config/site";

export const questions = [
  ["How do I enquire about a holiday?", "Choose a package and select Enquire now. Submit your travel details to save the enquiry for our team and receive a reference. You can then optionally open a WhatsApp draft to send yourself. An enquiry does not confirm a booking."],
  ["Can I customise a trip?", "Tell us your preferred dates, destination, group size and what you would like to experience. Our team can discuss a tailored itinerary and the available options with you."],
  ["Are flights and transfers included?", "Inclusions differ by package. Check the listed highlights and ask our team for the full itinerary, flight arrangements, transfers and any extras before confirming."],
  ["How do I confirm availability and the final price?", "Share your travel dates, number of travellers and preferred room arrangements. Our team will check availability and provide a quote for your plans."],
  ["Where can I check change and cancellation terms?", "Ask our team for the terms that apply to your chosen booking before you confirm. If you already have a booking, share its reference when contacting the team about a change."],
];

export function FaqSection() {
  return <section className="section shell faq-section" id="faq" aria-labelledby="faq-heading">
    <div className="faq-intro">
      <h2 id="faq-heading">A few helpful<br /><em>answers.</em></h2>
      <p>Have something else in mind?</p>
      <a className="text-link" href={WHATSAPP} target="_blank" rel="noopener noreferrer">Ask our team</a>
      <figure className="faq-image">
        <img src="/images/hero/coastal-journey-960.webp" alt="Traveller looking out across a turquoise coastline" loading="lazy" decoding="async" />
        <figcaption>Thoughtfully planned journeys, from Kuwait.</figcaption>
      </figure>
    </div>
    <div className="faq-list">{questions.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
  </section>;
}
