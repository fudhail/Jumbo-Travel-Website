# Design 9 cohesion review

Design 9 is the default and Design 2 is the sole alternate. Retired hero implementations are no longer rendered or offered by the selector. Invalid saved IDs fall back to 9. Design 2 keeps its existing page composition.

| Before | After | Why |
| --- | --- | --- |
| Seven design options and retired hero implementations | Two options: 2 and 9 | Keep the agreed comparison focused |
| Teal, navy and brown actions mixed across sections | Deep navy, white and Jumbo orange primary actions | One consistent identity |
| White WhatsApp action competing with other actions | Orange primary WhatsApp action, secondary outlined call | Clear action hierarchy |
| Duplicate About/planning sections and repeated IDs | One planning section and one FAQ | Remove repetition and fix anchors |
| Destination fallbacks linked to unrelated holidays | Match destination country to linked holiday; no first-package fallback | Prevent misleading enquiry targets |
| Nested FAQ panel and question cards | Two columns with simple disclosure rows | Improve scanning and mobile spacing |
| Mobile category count updates desynchronised photo/caption | Reset physical loop position to the selected category | Keep hero image, headline and card aligned |
| Experiences link without a matching Design 9 section | Omitted for Design 9 header and footer | Avoid dead navigation |

Carousel: horizontal active photo, inactive vertical photos stretch to image-plus-text height. Desktop preserves order until space is needed, then recycles up to two cards. Mobile uses adjacent single-card movement, a continuous 520ms centering calculation and offscreen equivalent copies for wraparound. Auto advance is 3.5 seconds; reduced motion and keyboard interaction remain immediate.

Validation: production build and all 51 tests passed during this pass. Rendered 1440x900, 390x844 and 320x740; Design 2 rendered at desktop and phone widths. Native FAQ uses details/summary. No enquiry submitted. Runtime captures live in delete/.impeccable/review and are not release assets. Image files and local HTTP responses checked; representative destination photos do not promise a particular hotel or ship. 21st generation was unavailable due to sign-in; local implementation used the existing stack.
