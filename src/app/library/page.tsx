"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { Badge, Button, Card, EmptyState, Modal, PageHeader, SectionHead, Skeleton, Toast, Tooltip, useToast } from "@/components/ui";
import { useAppStore, useHydrated } from "@/lib/store";
import type { SavedItem, SavedType } from "@/lib/types";
import { cn, copyText, formatDate } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const TYPE_LABELS: Record<SavedType, string> = {
  ayah: "Quran ayah",
  word: "Quran word",
  hadith: "Hadith",
  dua: "Dua",
  adhkar: "Dhikr",
  lesson: "Lesson",
  book: "Book",
  audio: "Audio",
  note: "Note",
  tajweed: "Tajweed",
  hajj: "Hajj and Umrah",
  terminology: "Term",
};

const TYPE_ICONS: Record<SavedType, IconName> = {
  ayah: "book",
  word: "book",
  hadith: "scroll",
  dua: "beads",
  adhkar: "beads",
  lesson: "lamp",
  book: "book",
  audio: "volume",
  note: "note",
  tajweed: "wave",
  hajj: "kaaba",
  terminology: "list",
};

const FOLDER_COLORS = ["#1b6b57", "#b48336", "#35617b", "#ad523c", "#685487"];

type SortKey = "newest" | "oldest" | "title";

export default function LibraryPage() {
  const { t } = useI18n();
  const hydrated = useHydrated();
  const toast = useToast();
  const saved = useAppStore((state) => state.library.saved);
  const folders = useAppStore((state) => state.library.folders);
  const removeSaved = useAppStore((state) => state.removeSaved);
  const createFolder = useAppStore((state) => state.createFolder);
  const deleteFolder = useAppStore((state) => state.deleteFolder);
  const toggleFolderItem = useAppStore((state) => state.toggleFolderItem);

  const [activeFolder, setActiveFolder] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | SavedType>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [folderName, setFolderName] = useState("");
  const [folderColor, setFolderColor] = useState(FOLDER_COLORS[0]);
  const [folderError, setFolderError] = useState("");
  const [organizing, setOrganizing] = useState<SavedItem | null>(null);

  const activeFolderObj = folders.find((folder) => folder.id === activeFolder) || null;

  const typeCounts = useMemo(() => {
    const counts = new Map<SavedType, number>();
    for (const item of saved) counts.set(item.type, (counts.get(item.type) || 0) + 1);
    return counts;
  }, [saved]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let items = saved.slice();
    if (activeFolderObj) {
      const ids = new Set(activeFolderObj.itemIds);
      items = items.filter((item) => ids.has(item.id));
    }
    if (typeFilter !== "all") items = items.filter((item) => item.type === typeFilter);
    if (q) items = items.filter((item) => `${item.title} ${item.subtitle || ""} ${item.snippet || ""} ${item.arabic || ""}`.toLowerCase().includes(q));
    if (sort === "oldest") items.sort((a, b) => a.addedAt.localeCompare(b.addedAt));
    else if (sort === "title") items.sort((a, b) => a.title.localeCompare(b.title));
    else items.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    return items;
  }, [saved, activeFolderObj, typeFilter, query, sort]);

  const submitFolder = (event: FormEvent) => {
    event.preventDefault();
    const name = folderName.trim();
    if (!name) {
      setFolderError("Give the folder a name first.");
      return;
    }
    if (folders.some((folder) => folder.name.toLowerCase() === name.toLowerCase())) {
      setFolderError("A folder with this name already exists.");
      return;
    }
    const id = createFolder(name, folderColor);
    setFolderName("");
    setFolderError("");
    setActiveFolder(id);
    toast.show(`Folder "${name}" created.`);
  };

  const removeFolder = (id: string, name: string) => {
    if (window.confirm(`Delete the folder "${name}"? Your saved items stay in the library.`)) {
      deleteFolder(id);
      if (activeFolder === id) setActiveFolder("all");
      toast.show("Folder deleted. Your saved items are still here.");
    }
  };

  const removeItem = (item: SavedItem) => {
    removeSaved(item.id);
    if (organizing?.id === item.id) setOrganizing(null);
    toast.show("Removed from your library.");
  };

  const copyItem = async (item: SavedItem) => {
    const text = `${item.title}\n\n${item.arabic ? `${item.arabic}\n\n` : ""}${item.snippet || ""}${item.subtitle ? `\n\n${item.subtitle}` : ""}`;
    const copied = await copyText(text);
    toast.show(copied ? "Copied. You can share it now." : "Copying is not available in this browser.");
  };

  if (!hydrated) {
    return (
      <div role="status" aria-label="Loading your library">
        <Skeleton style={{ height: 100, borderRadius: 24, marginBottom: 20 }} />
        <div className="grid">
          <Skeleton className="col-4 skeleton-card" style={{ height: 360 }} />
          <div className="col-8 stack">{[0, 1, 2].map((i) => <Skeleton key={i} className="skeleton-card" style={{ height: 110 }} />)}</div>
        </div>
      </div>
    );
  }

  const availableTypes = Array.from(typeCounts.keys());

  return (
    <div>
      <PageHeader
        eyebrow={t("page.library.eyebrow")}
        icon="bookmark"
        title={t("page.library.title")}
        description="Your bookmarked ayahs, hadiths, duas, lessons and guides, kept together in one calm place. Group them into folders and find anything again in a moment."
        actions={<Link href="/quran/" className="btn btn-secondary btn-sm"><Icon name="book" size={15} /> Read Quran</Link>}
      />

      <div className="row-wrap" style={{ marginBottom: 18 }}>
        <Badge tone="green" icon="bookmark">{saved.length} saved {saved.length === 1 ? "item" : "items"}</Badge>
        <Badge tone="gold" icon="folder">{folders.length} {folders.length === 1 ? "folder" : "folders"}</Badge>
        {availableTypes.slice(0, 5).map((type) => <Badge key={type} icon={TYPE_ICONS[type]}>{typeCounts.get(type)} {TYPE_LABELS[type]}</Badge>)}
      </div>

      <div className="grid">
        <aside className="col-4 stack">
          <Card>
            <SectionHead title="Folders" description="Group saved items by theme, for example Ramadan, prayer or family." />
            <div className="stack-sm" style={{ marginBottom: 14 }}>
              <button type="button" className={cn("folder-chip", activeFolder === "all" && "active")} style={activeFolder === "all" ? { borderColor: "var(--brand-2)", boxShadow: "0 0 0 2px color-mix(in srgb, var(--brand-2) 14%, transparent)" } : undefined} onClick={() => setActiveFolder("all")}>
                <span className="folder-dot" style={{ background: "var(--brand-2)" }} />
                <span className="grow" style={{ fontWeight: 650, fontSize: "0.86rem" }}>All saved items</span>
                <span className="pill">{saved.length}</span>
              </button>
              {folders.map((folder) => (
                <div key={folder.id} className="row" style={{ gap: 4 }}>
                  <button type="button" className="folder-chip grow" style={activeFolder === folder.id ? { borderColor: folder.color, boxShadow: "0 0 0 2px color-mix(in srgb, var(--brand-2) 14%, transparent)" } : undefined} onClick={() => setActiveFolder(folder.id)}>
                    <span className="folder-dot" style={{ background: folder.color }} />
                    <span className="grow" style={{ fontWeight: 650, fontSize: "0.86rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{folder.name}</span>
                    <span className="pill">{folder.itemIds.length}</span>
                  </button>
                  <Tooltip label={`Delete folder ${folder.name}`}>
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete folder ${folder.name}`} onClick={() => removeFolder(folder.id, folder.name)}><Icon name="trash" size={14} /></Button>
                  </Tooltip>
                </div>
              ))}
            </div>
            <form onSubmit={submitFolder} className="stack-sm">
              <label className="field">
                <span className="label">New folder</span>
                <input className="input" value={folderName} onChange={(event) => { setFolderName(event.target.value); setFolderError(""); }} placeholder="For example: Ramadan" maxLength={32} />
              </label>
              <div className="row-between">
                <div className="row" role="radiogroup" aria-label="Folder colour">
                  {FOLDER_COLORS.map((color) => (
                    <button key={color} type="button" role="radio" aria-checked={folderColor === color} aria-label={`Folder colour ${color}`} className="color-dot" style={{ background: color, outline: folderColor === color ? "2px solid var(--ink)" : "none", outlineOffset: 2 }} onClick={() => setFolderColor(color)} />
                  ))}
                </div>
                <Button type="submit" size="sm" icon="plus">Create folder</Button>
              </div>
              {folderError ? <p className="small" style={{ color: "var(--err)" }}>{folderError}</p> : null}
            </form>
          </Card>
          <div className="notice"><Icon name="shield" /><span>Your library is stored privately on this device. No account is needed.</span></div>
        </aside>

        <div className="col-8 stack">
          <Card>
            <div className="search-box" style={{ maxWidth: "none", marginBottom: 12 }}>
              <Icon name="search" size={17} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your saved items" aria-label="Search saved items" style={{ paddingRight: 14 }} />
            </div>
            <div className="row-wrap" style={{ justifyContent: "space-between" }}>
              <div className="row-wrap">
                <button type="button" className={cn("chip", typeFilter === "all" && "active")} onClick={() => setTypeFilter("all")}>All types</button>
                {availableTypes.map((type) => (
                  <button key={type} type="button" className={cn("chip", typeFilter === type && "active")} onClick={() => setTypeFilter(type)}>
                    <Icon name={TYPE_ICONS[type]} size={14} /> {TYPE_LABELS[type]} ({typeCounts.get(type)})
                  </button>
                ))}
              </div>
              <select className="select" style={{ width: 150, minHeight: 36, padding: "5px 30px 5px 10px", fontSize: "0.8rem" }} value={sort} onChange={(event) => setSort(event.target.value as SortKey)} aria-label="Sort saved items">
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="title">Title A to Z</option>
              </select>
            </div>
          </Card>

          <Card>
            <SectionHead
              title={activeFolderObj ? activeFolderObj.name : "Saved items"}
              description={`${filtered.length} ${filtered.length === 1 ? "item" : "items"}${activeFolderObj ? " in this folder" : ""}${typeFilter !== "all" ? ` · ${TYPE_LABELS[typeFilter]}` : ""}.`}
            />
            {filtered.length === 0 ? (
              saved.length === 0 ? (
                <EmptyState
                  icon="bookmark"
                  title="Nothing saved yet"
                  text="Use the bookmark icon on any ayah, hadith, dua or lesson. Saved items appear here and can be sorted into folders."
                  action={<div className="row-wrap"><Link href="/quran/" className="btn btn-primary btn-sm">Read Quran</Link><Link href="/adhkar/" className="btn btn-secondary btn-sm">Open adhkar</Link><Link href="/hadith/" className="btn btn-secondary btn-sm">Browse hadith</Link></div>}
                />
              ) : (
                <EmptyState icon="folder" title="No items match this view" text={activeFolderObj ? "This folder is empty, or no saved items in it match the current filter. Open any saved item and choose Add to folder." : "Try a different search or type filter."} action={<Button size="sm" icon="refresh" onClick={() => { setQuery(""); setTypeFilter("all"); if (activeFolderObj && activeFolderObj.itemIds.length === 0) setActiveFolder("all"); }}>Clear filters</Button>} />
              )
            ) : (
              <div>
                {filtered.map((item) => {
                  const inFolders = folders.filter((folder) => folder.itemIds.includes(item.id));
                  return (
                    <div key={item.id} className="saved-row">
                      <span className="saved-type"><Icon name={TYPE_ICONS[item.type] || "bookmark"} /></span>
                      <div className="grow">
                        <div className="row-wrap" style={{ gap: 7, marginBottom: 3 }}>
                          <Badge>{TYPE_LABELS[item.type] || item.type}</Badge>
                          {inFolders.map((folder) => <Badge key={folder.id} icon="folder">{folder.name}</Badge>)}
                          <Badge icon="calendar">Saved {formatDate(new Date(item.addedAt), { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</Badge>
                        </div>
                        {item.href ? (
                          <Link href={item.href} style={{ fontWeight: 680, fontSize: "0.92rem", lineHeight: 1.35, display: "inline-block" }}>{item.title}</Link>
                        ) : <strong style={{ fontSize: "0.92rem", lineHeight: 1.35, display: "block" }}>{item.title}</strong>}
                        {item.subtitle ? <p className="tiny muted" style={{ marginTop: 1 }}>{item.subtitle}</p> : null}
                        {item.snippet ? <p className="small muted" style={{ marginTop: 5, lineHeight: 1.65, overflowWrap: "anywhere" }}>{item.snippet}</p> : null}
                        <div className="row-wrap" style={{ marginTop: 8, gap: 4 }}>
                          {item.href ? <Link href={item.href} className="btn btn-secondary btn-sm">Open <Icon name="arrowRight" size={14} /></Link> : null}
                          <Tooltip label="Add to or remove from folders">
                            <Button variant="ghost" size="icon-sm" aria-label="Add to folder" onClick={() => setOrganizing(item)}><Icon name="folder" size={15} /></Button>
                          </Tooltip>
                          <Tooltip label="Copy text">
                            <Button variant="ghost" size="icon-sm" aria-label="Copy saved item" onClick={() => void copyItem(item)}><Icon name="copy" size={15} /></Button>
                          </Tooltip>
                          <Tooltip label="Remove from library">
                            <Button variant="ghost" size="icon-sm" aria-label="Remove from library" onClick={() => removeItem(item)}><Icon name="trash" size={15} /></Button>
                          </Tooltip>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={Boolean(organizing)}
        onClose={() => setOrganizing(null)}
        title="Add to folder"
        footer={<Button variant="primary" onClick={() => setOrganizing(null)}>Done</Button>}
      >
        {organizing ? (
          <>
            <p className="small muted" style={{ marginBottom: 12 }}>Choose the folders for <strong>{organizing.title}</strong>. An item can sit in more than one folder.</p>
            {folders.length === 0 ? (
              <div className="notice"><Icon name="info" /><span>You have no folders yet. Close this dialog and create a folder in the Folders card.</span></div>
            ) : (
              <div className="stack-sm">
                {folders.map((folder) => {
                  const checked = folder.itemIds.includes(organizing.id);
                  return (
                    <label key={folder.id} className="setting-row" style={{ cursor: "pointer", padding: "10px 12px", borderRadius: 12, background: checked ? "var(--surface-2)" : undefined }}>
                      <span className="row"><span className="folder-dot" style={{ background: folder.color }} /><strong style={{ fontSize: "0.88rem" }}>{folder.name}</strong><span className="tiny muted">({folder.itemIds.length})</span></span>
                      <input type="checkbox" checked={checked} onChange={() => toggleFolderItem(folder.id, organizing.id)} style={{ width: 18, height: 18, accentColor: "var(--brand-2)" }} aria-label={`Add to ${folder.name}`} />
                    </label>
                  );
                })}
              </div>
            )}
          </>
        ) : null}
      </Modal>
      <Toast message={toast.message} />
    </div>
  );
}
