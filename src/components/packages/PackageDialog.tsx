import { useEffect, useRef } from "react";
import { CloseIcon } from "../ui/Icon";
import { Eyebrow } from "../ui/Eyebrow";
import type { TravelPackage } from "../../types/travel";
import { EnquiryForm } from "./EnquiryForm";

export function PackageDialog({
  item,
  onClose,
}: {
  item: TravelPackage | null;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (item && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
  }, [item]);

  function close() {
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      className="enquiry-dialog"
      aria-labelledby="enquiry-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {item && (
        <div className="enquiry-layout">
          <div className="enquiry-summary">
            <img src={item.image} alt="" />

            <div className="summary-content">
              <Eyebrow>YOUR NEXT JOURNEY</Eyebrow>
              <h2 id="enquiry-title">{item.title}</h2>
              <p className="summary-meta">
                {item.destination} · {item.duration}
              </p>

              {item.price && <strong>{item.price}</strong>}
              <p>{item.description}</p>

              {item.variants && <p>{item.variants}</p>}

              {item.inclusions && (
                <ul>
                  {item.inclusions.map((value) => (
                    <li key={value}>{value}</li>
                  ))}
                </ul>
              )}

              <p className="summary-context">{item.context}</p>
            </div>
          </div>

          <div className="enquiry-panel">
            <button
              className="close-button"
              type="button"
              aria-label="Close enquiry"
              autoFocus
              onClick={close}
            >
              <CloseIcon />
            </button>

            <h3>Let’s plan your getaway.</h3>
            <p className="muted">
              Tell us a little about your plans. Our team will help with the
              details.
            </p>

            <EnquiryForm key={item.id} item={item} />
          </div>
        </div>
      )}
    </dialog>
  );
}
