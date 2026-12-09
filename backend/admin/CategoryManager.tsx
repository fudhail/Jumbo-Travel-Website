import { useEffect, useRef, useState } from 'react';
import type { CategorySettings } from '../../src/services/packages';
import {
  AlertIcon,
  CheckIcon,
  ImageIcon,
  OrderArrow,
  PlusIcon,
  TrashIcon,
} from './AdminIcons';

type CategoryDraft = { key: string; name: string; image: string };

type CategoryManagerProps = {
  categories: string[];
  images: Record<string, string>;
  defaultImages: Record<string, string>;
  packageCounts: Record<string, number>;
  saving: boolean;
  onDirtyChange: (dirty: boolean) => void;
  onSave: (categories: string[], images: Record<string, string>) => Promise<CategorySettings>;
  onUploadImage: (file: File) => Promise<string>;
};

const makeDrafts = (categories: string[], images: Record<string, string>, defaultImages: Record<string, string>): CategoryDraft[] =>
  categories.map((name, index) => {
    const image = images[name];
    return { key: `cat-${index}-${name}`, name, image: typeof image === 'string' ? image : defaultImages[name] || '' };
  });

const serializeDrafts = (drafts: CategoryDraft[]) =>
  JSON.stringify(drafts.map(({ name, image }) => ({ name: name.trim(), image })));

export function CategoryManager({
  categories,
  images,
  defaultImages,
  packageCounts,
  saving,
  onDirtyChange,
  onSave,
  onUploadImage,
}: CategoryManagerProps) {
  const nextKey = useRef(0);
  const newCategoryInput = useRef<HTMLInputElement>(null);
  const [drafts, setDrafts] = useState(() => makeDrafts(categories, images, defaultImages));
  const [savedDrafts, setSavedDrafts] = useState(() => makeDrafts(categories, images, defaultImages));
  const [newCategory, setNewCategory] = useState('');
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const dirty = serializeDrafts(drafts) !== serializeDrafts(savedDrafts);

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  useEffect(() => {
    const fillDefaults = (items: CategoryDraft[]) =>
      items.map((item) => item.image || !defaultImages[item.name] ? item : { ...item, image: defaultImages[item.name] });
    setDrafts(fillDefaults);
    setSavedDrafts(fillDefaults);
  }, [defaultImages]);

  const addCategory = () => {
    const name = newCategory.trim();
    if (!name) return;
    if (name.toLowerCase() === 'all') {
      setError('All is reserved for the public filter bar.');
      return;
    }
    if (drafts.some((item) => item.name.trim().toLowerCase() === name.toLowerCase())) {
      setError(`"${name}" is already in the category list.`);
      return;
    }
    if (drafts.length >= 20) {
      setError('You can add up to 20 holiday categories.');
      return;
    }
    nextKey.current += 1;
    setDrafts((old) => [...old, { key: `custom-${nextKey.current}`, name, image: '' }]);
    setNewCategory('');
    setError('');
    setNotice('');
  };

  const moveCategory = (index: number, delta: number) => {
    const next = index + delta;
    if (next < 0 || next >= drafts.length) return;
    setDrafts((old) => {
      const copy = [...old];
      [copy[index], copy[next]] = [copy[next], copy[index]];
      return copy;
    });
    setNotice('');
  };

  const updateCategory = (index: number, update: Partial<CategoryDraft>) => {
    setDrafts((old) => old.map((item, current) => current === index ? { ...item, ...update } : item));
    setError('');
    setNotice('');
  };

  const uploadImage = async (index: number, file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError('Choose a JPEG, PNG or WebP image under 10 MB.');
      return;
    }
    setUploadingIndex(index);
    setError('');
    setNotice('');
    try {
      updateCategory(index, { image: await onUploadImage(file) });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Image upload failed.');
    } finally {
      setUploadingIndex(null);
    }
  };

  const save = async () => {
    const names = drafts.map((item) => item.name.trim());
    if (names.some((name) => !name)) {
      setError('Category names cannot be blank.');
      return;
    }
    if (names.some((name) => name.toLowerCase() === 'all')) {
      setError('All is reserved for the public filter bar.');
      return;
    }
    if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) {
      setError('Category names must be unique.');
      return;
    }
    const categoryImages = Object.fromEntries(
      drafts.flatMap((item, index) => item.image ? [[names[index], item.image]] : []),
    );
    setError('');
    setNotice('');
    try {
      const saved = await onSave(names, categoryImages);
      const next = makeDrafts(saved.categories, saved.images, defaultImages);
      setDrafts(next);
      setSavedDrafts(next);
      setNotice('Homepage categories and images saved.');
      onDirtyChange(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save categories.');
    }
  };

  return (
    <div className="content">
      <div className="page-heading">
        <div>
          <div className="eyebrow"><span />HOMEPAGE CONTENT</div>
          <h1>Categories &amp; imagery</h1>
          <p>Manage homepage filters and hero photos. Saving updates the live website immediately.</p>
        </div>
        <div className="category-manager-actions">
          {dirty && (
            <button
              type="button"
              className="secondary-btn"
              disabled={saving || uploadingIndex !== null}
              onClick={() => {
                setDrafts(savedDrafts);
                setError('');
                setNotice('');
              }}
            >
              Discard changes
            </button>
          )}
          <button type="button" className="primary add-cta" disabled={saving || uploadingIndex !== null || !dirty} onClick={() => void save()}>
            <span>{saving ? 'Saving...' : 'Save to website'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="alert error" role="alert">
          <AlertIcon />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="alert success" role="status">
          <CheckIcon />
          <span>{notice}</span>
        </div>
      )}

      <section className="category-manager" aria-label="Homepage categories and images">
        <div className="category-manager-head">
          <div>
            <strong>Holiday categories</strong>
            <p>Use the arrows to set the order shown in the public filters and hero.</p>
          </div>
        </div>

        <div className="category-list">
          {drafts.map((item, index) => (
            <div className="category-row category-image-row" key={item.key}>
              <span className="category-order-index">{index + 1}</span>
              <div className="category-image-preview">
                {item.image ? <img src={item.image} alt="" /> : <><ImageIcon /><span>No custom image</span></>}
              </div>
              <div className="category-field-group">
                <input
                  type="text"
                  value={item.name}
                  maxLength={60}
                  aria-label={`Category ${index + 1}`}
                  onChange={(event) => updateCategory(index, { name: event.target.value })}
                />
                <div className="category-image-actions">
                  <label className="category-upload-button">
                    <ImageIcon />
                    <span>{uploadingIndex === index ? 'Uploading...' : item.image ? 'Replace image' : 'Upload image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label={`Upload image for ${item.name || `category ${index + 1}`}`}
                      disabled={saving || uploadingIndex !== null}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.currentTarget.value = '';
                        void uploadImage(index, file);
                      }}
                    />
                  </label>
                  {item.image && item.image !== defaultImages[item.name] && (
                    <button
                      type="button"
                      className="category-remove-image"
                      disabled={saving || uploadingIndex !== null}
                      aria-label={`Use default image for ${item.name}`}
                      onClick={() => updateCategory(index, { image: defaultImages[item.name] || '' })}
                    >
                      Use default image
                    </button>
                  )}
                </div>
              </div>
              <span className="category-count">{typeof packageCounts[item.name.trim().toLowerCase()] === 'number' ? packageCounts[item.name.trim().toLowerCase()] : 0} pkgs</span>
              <div className="category-row-controls">
                <button type="button" className="icon-btn" aria-label={`Move ${item.name} earlier`} disabled={index === 0 || saving || uploadingIndex !== null} onClick={() => moveCategory(index, -1)}>
                  <OrderArrow up />
                </button>
                <button type="button" className="icon-btn" aria-label={`Move ${item.name} later`} disabled={index === drafts.length - 1 || saving || uploadingIndex !== null} onClick={() => moveCategory(index, 1)}>
                  <OrderArrow up={false} />
                </button>
                <button type="button" className="icon-btn danger" aria-label={`Remove ${item.name}`} disabled={drafts.length <= 1 || saving || uploadingIndex !== null} onClick={() => {
                  setDrafts((old) => old.filter((_, current) => current !== index));
                  setNotice('');
                }}>
                  <TrashIcon />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="category-add-row">
          <label className="sr-only" htmlFor="new-category-name">New category name</label>
          <input ref={newCategoryInput} id="new-category-name"
            type="text"
            placeholder="Add a category (e.g. Honeymoon, Luxury, Safari)"
            value={newCategory}
            maxLength={60}
            disabled={saving || uploadingIndex !== null}
            onChange={(event) => setNewCategory(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addCategory();
              }
            }}
          />
          <button type="button" className="secondary-btn" disabled={!newCategory.trim() || saving || uploadingIndex !== null} onClick={addCategory}>
            <PlusIcon />
            <span>Add category</span>
          </button>
        </div>
      </section>
      <button type="button" className="primary staff-add-action category-add-shortcut" disabled={saving || uploadingIndex !== null} onClick={() => {
        newCategoryInput.current?.focus();
        newCategoryInput.current?.scrollIntoView({ block:"center", behavior:"auto" });
      }}><PlusIcon /><span>Add category</span></button>
    </div>
  );
}
