import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useConfirmation } from "../ui/useConfirmation";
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
  const { confirm, confirmationDialog } = useConfirmation();
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 700px)").matches);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const dragStartY = useRef<number | null>(null);
  const dragPointerId = useRef<number | null>(null);
  const movedRef = useRef(false);

  useEffect(() => {
    setDirty(false);
    setSheetExpanded(false);
    setDragY(0);
    setDragging(false);
  }, [item?.id]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const update = () => setCompact(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!item) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [!!item]);

  useEffect(() => {
    if (item && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
  }, [item]);

  async function close() {
    if (submitting) return;
    if (dirty && !(await confirm({ title: "Close your enquiry?", message: "The details you entered have not been saved here. Keep editing, or discard them and close this enquiry.", confirmLabel: "Discard and close", cancelLabel: "Keep editing" }))) return;
    dialog.current?.close();
  }

  function startSheetDrag(event: PointerEvent<HTMLDivElement>) {
    if (!compact || submitting) return;
    if ((event.target as HTMLElement).closest(".close-button")) return;
    dragStartY.current = event.clientY;
    dragPointerId.current = event.pointerId;
    movedRef.current = false;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveSheetDrag(event: PointerEvent<HTMLDivElement>) {
    if (dragStartY.current === null || dragPointerId.current !== event.pointerId) return;
    const delta = event.clientY - dragStartY.current;
    if (Math.abs(delta) > 5) movedRef.current = true;
    if (delta > 0) {
      setDragY(Math.min(delta, 360));
    } else {
      setDragY(Math.max(delta * 0.25, -24));
    }
  }

  function endSheetDrag(event: PointerEvent<HTMLDivElement>) {
    if (dragStartY.current === null || dragPointerId.current !== event.pointerId) return;
    const delta = event.clientY - dragStartY.current;
    dragStartY.current = null;
    dragPointerId.current = null;
    setDragging(false);
    setDragY(0);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (delta < -36) {
      setSheetExpanded(true);
      return;
    }
    if (delta > 115) {
      void close();
      return;
    }
    if (sheetExpanded && delta > 44) {
      setSheetExpanded(false);
    }
  }

  const sheetStyle = compact && dragY !== 0
    ? { transform: `translateY(${dragY}px)` }
    : undefined;

  return (
    <>
    <dialog
      ref={dialog}
      className={`enquiry-dialog ${compact && sheetExpanded ? "is-expanded" : ""} ${dragging ? "is-dragging" : ""}`}
      style={sheetStyle}
      aria-labelledby="enquiry-title"
      onClose={() => {
        setSheetExpanded(false);
        setDragY(0);
        setDragging(false);
        onClose();
      }}
      onInput={() => setDirty(true)}
      onCancel={event => { event.preventDefault(); void close(); }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {item && (
        <>
          <div
            className="dialog-close-bar"
            onPointerDown={startSheetDrag}
            onPointerMove={moveSheetDrag}
            onPointerUp={endSheetDrag}
            onPointerCancel={endSheetDrag}
          >
            <span className="dialog-mobile-label">PACKAGE ENQUIRY</span>
            <button
              type="button"
              className="sheet-grabber-btn"
              aria-label={sheetExpanded ? "Collapse sheet height" : "Expand sheet to full height"}
              aria-expanded={sheetExpanded}
              onClick={() => {
                if (!movedRef.current) setSheetExpanded((open) => !open);
              }}
            >
              <span className="sheet-grabber" aria-hidden="true" />
            </button>
            <button
              className="close-button"
              type="button"
              aria-label="Close enquiry"
              autoFocus
              onClick={close}
            >
              <CloseIcon />
            </button>
          </div>
          <div className="enquiry-layout">
            <div className="enquiry-summary">
              <div className="summary-top">
                <img src={item.image} alt="" />
                <div className="summary-header">
                  <Eyebrow>YOUR NEXT JOURNEY</Eyebrow>
                  <h2 id="enquiry-title">{item.title}</h2>
                  <p className="summary-meta">
                    {item.destination} · {item.duration}
                  </p>
                  {item.price && <strong className="summary-price">{item.price}</strong>}
                </div>
              </div>

              <div className="summary-content">
                <details className="package-summary-details" open={!compact}>
                  <summary>
                    <span>Package details &amp; inclusions</span>
                    <span className="summary-toggle-icon" aria-hidden="true">+</span>
                  </summary>
                  <div className="summary-details-body">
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
                </details>
              </div>
            </div>

          <div className="enquiry-panel">
            <h3>Let’s plan your getaway.</h3>
            <p className="muted">
              Tell us a little about your plans. Our team will help with the
              details.
            </p>

            <EnquiryForm key={item.id} item={item} onSubmittingChange={setSubmitting} onSubmitted={() => setDirty(false)} />
          </div>
        </div>
        </>
      )}
    </dialog>
    {confirmationDialog}
    </>
  );
}
