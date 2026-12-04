'use client';

import React, { useState, useEffect } from 'react';
import { 
  Shield, Key, Lock, Unlock, Plus, RefreshCw, Check, Copy, 
  Trash2, ExternalLink, Terminal, AlertTriangle, FileText, 
  Award, Eye, CheckCircle2, Server, Download, Globe, Sparkles, Folder, Edit3,
  BookOpen, Image as ImageIcon, Upload, X, Wrench, Code2, Loader2, MessageSquare
} from 'lucide-react';
import Link from 'next/link';
import MarkdownRenderer from '@/components/writeups/MarkdownRenderer';

export default function AdminPage() {
  const [adminKey, setAdminKey] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<'passwords' | 'writeups' | 'new-writeup' | 'certs' | 'notes' | 'tools' | 'notion'>('passwords');
  
  // Data state
  const [writeups, setWriteups] = useState<any[]>([]);
  const [certs, setCerts] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [tools, setTools] = useState<any[]>([]);
  const [notionStatus, setNotionStatus] = useState<any>(null);
  const [notionPages, setNotionPages] = useState<any[]>([]);
  const [notionCategoryFilter, setNotionCategoryFilter] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Edit Writeup Modal state
  const [editingWriteup, setEditingWriteup] = useState<any | null>(null);

  // Edit Cert Modal state
  const [editingCert, setEditingCert] = useState<any | null>(null);

  // Edit Note Modal state
  const [editingNote, setEditingNote] = useState<any | null>(null);

  // Edit Tool Modal state
  const [editingTool, setEditingTool] = useState<any | null>(null);

  // Import Modal state
  const [selectedNotionPage, setSelectedNotionPage] = useState<any | null>(null);
  const [aiRefining, setAiRefining] = useState(false);
  const [aiCustomInstructions, setAiCustomInstructions] = useState<string>('');
  const [aiComparison, setAiComparison] = useState<{ raw: string; refined: string } | null>(null);
  const [showAiComparisonModal, setShowAiComparisonModal] = useState(false);
  const [comparisonLeftView, setComparisonLeftView] = useState<'preview' | 'raw'>('preview');
  const [comparisonRightView, setComparisonRightView] = useState<'preview' | 'edit'>('preview');
  const [adminGeminiKey, setAdminGeminiKey] = useState<string>('');

  // Notion Notes Hub state (Separate workspace for TIL / Field Notes)
  const [notionNotesStatus, setNotionNotesStatus] = useState<any>(null);
  const [notionNotesPages, setNotionNotesPages] = useState<any[]>([]);
  const [notionNotesCustomKey, setNotionNotesCustomKey] = useState<string>('');
  const [selectedNotionNotePage, setSelectedNotionNotePage] = useState<any | null>(null);
  const [noteImportConfig, setNoteImportConfig] = useState({
    title: '',
    slug: '',
    category: 'Active Directory',
    tags: '',
    readTime: '3 min read',
    summary: '',
    content: '',
    isLocked: false,
    unlockPassword: '',
  });
  const [isNoteRefining, setIsNoteRefining] = useState(false);
  const [noteAiComparison, setNoteAiComparison] = useState<{ raw: string; refined: string } | null>(null);
  const [showNoteAiModal, setShowNoteAiModal] = useState(false);
  const [noteCustomDirectives, setNoteCustomDirectives] = useState<string>('');
  const [showNotionNotesHub, setShowNotionNotesHub] = useState(false);
  const [isRefreshingNotes, setIsRefreshingNotes] = useState(false);
  const [directNoteInput, setDirectNoteInput] = useState('');

  const [importConfig, setImportConfig] = useState({
    title: '',
    isProLab: false,
    platform: 'HTB',
    difficulty: 'Medium',
    os: 'Linux',
    tags: '',
    summary: '',
    initialAccessVector: '',
    privEscVector: '',
    unlockPassword: '',
    content: '',
  });

  // Certificate form state
  const [newCert, setNewCert] = useState({
    name: '',
    fullName: '',
    issuer: 'OffSec',
    date: '2024',
    status: 'earned',
    credentialId: '',
    badgeColor: '#00ff66',
    description: '',
    skillsCovered: '',
    isProLab: false,
    writeupSlug: '',
    badgeImagePath: '',
  });

  // Technique Note form state
  const [newNote, setNewNote] = useState({
    title: '',
    slug: '',
    category: 'Active Directory',
    date: new Date().toISOString().split('T')[0],
    tags: '',
    readTime: '3 min read',
    summary: '',
    content: '',
    isLocked: false,
    unlockPassword: '',
  });

  // Security Tool form state
  const [newTool, setNewTool] = useState({
    name: '',
    description: '',
    language: 'Python',
    category: 'AD Exploitation',
    tags: '',
    githubUrl: '',
    relatedWriteupSlug: '',
    displayOrder: 0,
  });

  // New writeup form state
  const [newWriteup, setNewWriteup] = useState({
    title: '',
    slug: '',
    platform: 'HTB',
    difficulty: 'Medium',
    os: 'Linux',
    tags: 'Active Directory, PrivEsc, Web',
    summary: '',
    initialAccessVector: '',
    privEscVector: '',
    previewContent: '## 1. Initial Reconnaissance\n\nTarget IP: 10.10.11.x\n\n```bash:command\n$ nmap -sC -sV -p- -oN nmap/initial.txt 10.10.11.x\n```',
    fullContent: '## 2. Exploitation & Foothold\n\nExploitation steps here...\n\n## 3. Privilege Escalation\n\nRoot flag obtained:\n\n```bash:command\n# cat /root/root.txt\n```',
    isRetired: false,
    isProLab: false,
    unlockPassword: '',
    points: 30,
    ipAddress: '',
    featured: false,
  });

  useEffect(() => {
    // Clean up legacy insecure browser storage secrets if present
    try {
      sessionStorage.removeItem('admin_key');
      localStorage.removeItem('gemini_api_key');
      localStorage.removeItem('notion_notes_api_key');
    } catch (_) {}

    // Check existing HttpOnly signed session cookie
    fetch('/api/admin/auth', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated) {
          setIsAuthenticated(true);
          fetchData();
        } else if (data && data.configured === false) {
          setMessage({
            type: 'error',
            text: 'Server Admin Auth Not Configured: Set ADMIN_PASSWORD or ADMIN_PASSWORD_HASH in environment variables.',
          });
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkAuth = async (key: string) => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: key }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setIsAuthenticated(true);
        setAdminKey('');
        fetchData();
      } else {
        setMessage({ type: 'error', text: data.error || 'Access Denied: Invalid Administrative Passphrase' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } catch (_) {}
    setIsAuthenticated(false);
    setAdminKey('');
    setWriteups([]);
    setNotes([]);
    setNotionPages([]);
    setNotionNotesPages([]);
  };

  const fetchNotionNotes = async (customToken?: string, directTarget?: string, silent: boolean = false) => {
    setIsRefreshingNotes(true);
    try {
      const headers: Record<string, string> = {};
      const token = customToken !== undefined ? customToken : notionNotesCustomKey;
      if (token) {
        headers['x-notion-notes-key'] = token;
      }

      const sRes = await fetch('/api/admin/notion-notes/status', { headers });
      if (sRes.ok) {
        const sData = await sRes.json();
        setNotionNotesStatus(sData);
      }

      const pagesUrl = directTarget
        ? `/api/admin/notion-notes/pages?target=${encodeURIComponent(directTarget)}`
        : '/api/admin/notion-notes/pages';

      const pRes = await fetch(pagesUrl, { headers });
      const pData = await pRes.json();

      if (pRes.ok) {
        const pages = pData.pages || [];
        setNotionNotesPages(pages);
        setShowNotionNotesHub(true);

        if (pages.length > 0) {
          if (!silent) {
            setMessage({
              type: 'success',
              text: directTarget
                ? `Found note: "${pages[0].title}"!`
                : `Discovered ${pages.length} note(s) from Notion Notes workspace!`,
            });
          }
          if (directTarget && pages[0]) {
            setSelectedNotionNotePage(pages[0]);
            setNoteImportConfig({
              title: pages[0].title,
              slug: (pages[0].title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
              category: pages[0].category || 'Active Directory',
              tags: Array.isArray(pages[0].tags) ? pages[0].tags.join(', ') : (pages[0].tags || 'Active Directory, CTF'),
              readTime: '4 min read',
              summary: `${pages[0].title} offensive tradecraft notes and technique breakdown.`,
              content: '',
              isLocked: false,
              unlockPassword: '',
            });
          }
        } else if (!silent) {
          setMessage({
            type: 'error',
            text: 'Notion search returned 0 pages. You can paste the note page URL or ID directly below to fetch it instantly!',
          });
        }
      } else if (!silent && (token || directTarget)) {
        setMessage({
          type: 'error',
          text: pData.error || 'Failed to fetch Notion pages. Please verify your Notion Notes API token.',
        });
      }
    } catch (err: any) {
      console.error('Failed to fetch Notion Notes:', err);
      if (!silent) {
        setMessage({ type: 'error', text: err.message || 'Error connecting to Notion' });
      }
    } finally {
      setIsRefreshingNotes(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch writeups
      const wRes = await fetch('/api/admin/writeups', { cache: 'no-store' });
      if (wRes.ok) {
        const wData = await wRes.json();
        setWriteups(wData || []);
      } else {
        const errData = await wRes.json().catch(() => ({}));
        setMessage({
          type: 'error',
          text: errData.error || `Failed to load writeups (${wRes.status})`,
        });
      }

      // Fetch certs
      const cRes = await fetch(`/api/certificates?t=${Date.now()}`, { cache: 'no-store' });
      if (cRes.ok) {
        const cData = await cRes.json();
        setCerts(cData || []);
      }

      // Fetch technique notes (admin view with full data)
      const tRes = await fetch('/api/admin/til', { cache: 'no-store' });
      if (tRes.ok) {
        const tData = await tRes.json();
        setNotes(tData || []);
      } else if (wRes.ok) {
        const errData = await tRes.json().catch(() => ({}));
        setMessage({
          type: 'error',
          text: errData.error || `Failed to load TIL notes (${tRes.status})`,
        });
      }

      // Fetch tools
      const toolRes = await fetch('/api/tools', { cache: 'no-store' });
      if (toolRes.ok) {
        const toolData = await toolRes.json();
        setTools(toolData || []);
      }

      // Fetch Notion status & discoverable pages
      const nRes = await fetch('/api/sync/notion/status', { cache: 'no-store' });
      if (nRes.ok) {
        const nData = await nRes.json();
        setNotionStatus(nData);
      }

      const pRes = await fetch('/api/admin/notion/pages', { cache: 'no-store' });
      if (pRes.ok) {
        const pData = await pRes.json();
        setNotionPages(pData.pages || []);
      }

      // Fetch Notion Notes silently on background refresh
      await fetchNotionNotes(undefined, undefined, true);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyPassword = (slug: string, pw: string) => {
    navigator.clipboard.writeText(pw);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2500);
  };

  const handleGeneratePassword = (title: string, isProLab: boolean) => {
    const machine = (title || 'Target').replace(/[^a-zA-Z0-9]/g, '');
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    const randHex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    if (isProLab) {
      return `HTB{${machine}_ProLab_Enterprise_${randHex}!}`;
    }
    return `HTB{${machine}_pwn3d_${randHex}_root!}`;
  };

  const handleCreateWriteup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/writeups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...newWriteup,
          platform: newWriteup.isProLab ? 'HTB Pro Lab' : newWriteup.platform,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: `Writeup "${newWriteup.title}" published successfully to Supabase!` });
        fetchData();
        setActiveTab('passwords');
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to create writeup' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleImportNotionPage = async () => {
    if (!selectedNotionPage) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/notion/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pageId: selectedNotionPage.id,
          overrides: {
            title: importConfig.title,
            isProLab: importConfig.isProLab,
            platform: importConfig.isProLab ? 'HTB Pro Lab' : importConfig.platform,
            difficulty: importConfig.difficulty,
            os: importConfig.os,
            tags: importConfig.tags,
            summary: importConfig.summary,
            initialAccessVector: importConfig.initialAccessVector,
            privEscVector: importConfig.privEscVector,
            unlockPassword: importConfig.unlockPassword,
            content: importConfig.content || undefined,
          },
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage({ 
          type: 'success', 
          text: `Successfully imported "${importConfig.title}" from Notion! (${data.imagesRehosted} screenshots re-hosted to Supabase Storage, PDF created).` 
        });
        setSelectedNotionPage(null);
        fetchData();
        setActiveTab('passwords');
      } else {
        setMessage({ type: 'error', text: data.error || 'Import failed' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerAiRefine = async (pageId: string, customDirectives?: string) => {
    setAiRefining(true);
    setMessage(null);
    const instructionsToSend = customDirectives !== undefined ? customDirectives : aiCustomInstructions;
    try {
      const res = await fetch('/api/admin/notion/refine', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          pageId,
          pageTitle: selectedNotionPage?.title || importConfig.title,
          customInstructions: instructionsToSend?.trim() || undefined,
          geminiApiKey: adminGeminiKey || undefined,
        }),
      });
      const text = await res.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch (err) {
        throw new Error(`Server returned error (${res.status}): ${text.slice(0, 180)}`);
      }

      if (res.ok && data.success) {
        setAiComparison({
          raw: data.rawMarkdown,
          refined: data.refinedMarkdown,
        });
        setImportConfig((prev) => ({
          ...prev,
          summary: data.metadata?.summary || prev.summary,
          initialAccessVector: data.metadata?.initialAccessVector || prev.initialAccessVector,
          privEscVector: data.metadata?.privEscVector || prev.privEscVector,
          tags: data.metadata?.tags || prev.tags,
          difficulty: data.metadata?.difficulty || prev.difficulty,
          os: data.metadata?.os || prev.os,
          content: data.refinedMarkdown,
        }));
        setShowAiComparisonModal(true);
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to refine with AI' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setAiRefining(false);
    }
  };

  const handleTriggerNoteAiRefine = async (pageId: string, customDirectives?: string) => {
    setIsNoteRefining(true);
    setMessage(null);
    try {
      const token = notionNotesCustomKey || undefined;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['x-notion-notes-key'] = token;
      }

      const res = await fetch('/api/admin/notion-notes/refine', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          pageId,
          pageTitle: selectedNotionNotePage?.title || noteImportConfig.title,
          customInstructions: customDirectives !== undefined ? customDirectives : noteCustomDirectives,
          isLocked: noteImportConfig.isLocked,
          geminiApiKey: adminGeminiKey || undefined,
          notionToken: token,
          notionNotesApiKey: token,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setNoteAiComparison({
          raw: data.rawMarkdown,
          refined: data.refinedMarkdown,
        });

        const refinedTitle = data.metadata?.title || noteImportConfig.title;
        const refinedSlug = refinedTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

        setNoteImportConfig((prev) => ({
          ...prev,
          title: refinedTitle,
          slug: refinedSlug || prev.slug,
          category: data.metadata?.category || prev.category,
          tags: data.metadata?.tags || prev.tags,
          readTime: data.metadata?.readTime || prev.readTime,
          summary: data.metadata?.summary || prev.summary,
          content: data.refinedMarkdown,
        }));
        setShowNoteAiModal(true);
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to refine note with AI' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setIsNoteRefining(false);
    }
  };

  const handleImportNotionNote = async () => {
    if (!selectedNotionNotePage) return;
    setLoading(true);
    setMessage(null);
    try {
      const token = notionNotesCustomKey || undefined;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['x-notion-notes-key'] = token;
      }

      const res = await fetch('/api/admin/notion-notes/import', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          pageId: selectedNotionNotePage.id,
          overrides: {
            title: noteImportConfig.title,
            slug: noteImportConfig.slug || undefined,
            category: noteImportConfig.category,
            tags: noteImportConfig.tags,
            readTime: noteImportConfig.readTime,
            summary: noteImportConfig.summary,
            content: noteImportConfig.content || undefined,
            isLocked: noteImportConfig.isLocked,
            unlockPassword: noteImportConfig.isLocked ? noteImportConfig.unlockPassword : '',
          },
          notionToken: token,
          notionNotesApiKey: token,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage({
          type: 'success',
          text: `Successfully imported "${noteImportConfig.title}" from Notion Notes! (${data.imagesRehosted || 0} GIFs/images re-hosted).`,
        });
        setSelectedNotionNotePage(null);
        setShowNoteAiModal(false);
        fetchData();
        fetchNotionNotes();
        setActiveTab('notes');
      } else {
        setMessage({ type: 'error', text: data.error || 'Import failed' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateWriteup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWriteup) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/writeups/${editingWriteup.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: editingWriteup.title,
          platform: editingWriteup.platform,
          difficulty: editingWriteup.difficulty,
          os: editingWriteup.os,
          summary: editingWriteup.summary,
          initialAccessVector: editingWriteup.initial_access_vector,
          privEscVector: editingWriteup.priv_esc_vector,
          tags: editingWriteup.tags,
          unlockPassword: editingWriteup.unlock_password,
          isProLab: editingWriteup.is_pro_lab,
          isRetired: editingWriteup.is_retired,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: `Successfully updated writeup "${editingWriteup.title}"!` });
        setEditingWriteup(null);
        fetchData();
      } else {
        setMessage({ type: 'error', text: data.error || 'Update failed' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCert = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/certificates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCert),
      });

      if (res.ok) {
        setMessage({ type: 'success', text: `Certificate "${newCert.name}" saved to Supabase!` });
        setNewCert({
          name: '',
          fullName: '',
          issuer: 'OffSec',
          date: '2024',
          status: 'earned',
          credentialId: '',
          badgeColor: '#00ff66',
          description: '',
          skillsCovered: '',
          isProLab: false,
          writeupSlug: '',
          badgeImagePath: '',
        });
        fetchData();
      } else {
        const d = await res.json();
        setMessage({ type: 'error', text: d.error || 'Failed to save certificate' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUploadImageFile = async (file: File, folder: string = 'notes'): Promise<string | null> => {
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/admin/upload-image', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        return data.url;
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to upload image' });
        return null;
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUpdateCert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCert) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/certificates/${editingCert.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingCert),
      });
      if (res.ok) {
        const updatedCert = await res.json().catch(() => null);
        setMessage({ type: 'success', text: `Certificate "${editingCert.name}" updated successfully!` });
        if (updatedCert && updatedCert.id) {
          setCerts((prev) => prev.map((c) => (c.id === editingCert.id ? updatedCert : c)));
        }
        setEditingCert(null);
        fetchData();
      } else {
        const d = await res.json();
        setMessage({ type: 'error', text: d.error || 'Failed to update certificate' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/til', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newNote,
          tags: newNote.tags.split(',').map((t) => t.trim()).filter(Boolean),
          isLocked: newNote.isLocked,
          unlockPassword: newNote.isLocked ? newNote.unlockPassword : undefined,
        }),
      });
      if (res.ok) {
        setMessage({ type: 'success', text: `Technique note "${newNote.title}" saved successfully!` });
        setNewNote({
          title: '',
          slug: '',
          category: 'Active Directory',
          date: new Date().toISOString().split('T')[0],
          tags: '',
          readTime: '3 min read',
          summary: '',
          content: '',
          isLocked: false,
          unlockPassword: '',
        });
        fetchData();
      } else {
        const d = await res.json();
        setMessage({ type: 'error', text: d.error || 'Failed to create note' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNote) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/til/${editingNote.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...editingNote,
          isLocked: editingNote.isLocked,
          unlockPassword: editingNote.isLocked ? editingNote.unlockPassword : '',
        }),
      });
      if (res.ok) {
        setMessage({ type: 'success', text: `Note "${editingNote.title}" updated successfully!` });
        setEditingNote(null);
        fetchData();
      } else {
        const d = await res.json();
        setMessage({ type: 'error', text: d.error || 'Failed to update note' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteNote = async (id: string, title: string) => {
    if (!confirm(`Delete technique note "${title}"?`)) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/til/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setMessage({ type: 'success', text: `Deleted note "${title}"` });
        fetchData();
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTool = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newTool,
          tags: newTool.tags.split(',').map((t) => t.trim()).filter(Boolean),
        }),
      });
      if (res.ok) {
        setMessage({ type: 'success', text: `Tool "${newTool.name}" created successfully!` });
        setNewTool({
          name: '',
          description: '',
          language: 'Python',
          category: 'AD Exploitation',
          tags: '',
          githubUrl: '',
          relatedWriteupSlug: '',
          displayOrder: 0,
        });
        fetchData();
      } else {
        const d = await res.json();
        setMessage({ type: 'error', text: d.error || 'Failed to create tool' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTool) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/tools/${editingTool.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingTool),
      });
      if (res.ok) {
        setMessage({ type: 'success', text: `Tool "${editingTool.name}" updated successfully!` });
        setEditingTool(null);
        fetchData();
      } else {
        const d = await res.json();
        setMessage({ type: 'error', text: d.error || 'Failed to update tool' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTool = async (id: string, name: string) => {
    if (!confirm(`Delete security tool "${name}"?`)) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/tools/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setMessage({ type: 'success', text: `Deleted tool "${name}"` });
        fetchData();
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCert = async (id: string, name: string) => {
    if (!confirm(`Delete certificate "${name}" from Supabase?`)) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/certificates/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setMessage({ type: 'success', text: `Deleted certificate "${name}"` });
        setCerts((prev) => prev.filter((c) => c.id !== id && c.name !== name));
        fetchData();
      } else {
        const d = await res.json().catch(() => ({}));
        setMessage({ type: 'error', text: d.error || 'Failed to delete certificate' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleRetirement = async (id: string, currentStatus: boolean, title: string) => {
    if (!confirm(`Mark "${title}" as ${currentStatus ? 'ACTIVE (Locked)' : 'RETIRED (Public for all)'}?`)) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/admin/writeups/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isRetired: !currentStatus }),
      });

      if (res.ok) {
        setMessage({ type: 'success', text: `Updated "${title}" status to ${!currentStatus ? 'RETIRED' : 'ACTIVE'}` });
        fetchData();
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteWriteup = async (id: string, title: string) => {
    if (!confirm(`DANGER: Permanently delete writeup "${title}" from Supabase?`)) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/admin/writeups/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setMessage({ type: 'success', text: `Deleted "${title}"` });
        fetchData();
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  };

  // 1. AUTH SCREEN
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#050708] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#0a0f14] border border-[#00ff66]/30 rounded-xl p-8 shadow-2xl shadow-[#00ff66]/10">
          <div className="flex items-center gap-3 mb-6 border-b border-[#1b2631] pb-4">
            <div className="p-2.5 bg-[#00ff66]/10 border border-[#00ff66]/40 rounded-lg">
              <Shield className="w-6 h-6 text-[#00ff66]" />
            </div>
            <div>
              <h1 className="text-lg font-mono font-bold text-[#00ff66]">ROOT ACCESS CONTROL</h1>
              <p className="text-xs text-gray-400 font-mono">Nulbyt3 Vault Management Console</p>
            </div>
          </div>

          {message && (
            <div className={`p-3 rounded-lg mb-5 text-xs font-mono border ${
              message.type === 'error' ? 'bg-red-500/10 border-red-500/40 text-red-400' : 'bg-green-500/10 border-green-500/40 text-green-400'
            }`}>
              {message.text}
            </div>
          )}

          <form onSubmit={(e) => { e.preventDefault(); checkAuth(adminKey); }}>
            <div className="mb-5">
              <label className="block text-xs font-mono text-gray-400 mb-2 uppercase tracking-wider">
                Administrative Passphrase
              </label>
              <div className="relative">
                <Key className="absolute left-3.5 top-3 w-4 h-4 text-gray-500" />
                <input
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="Enter administrative passphrase"
                  className="w-full bg-[#050708] border border-[#1b2631] rounded-lg pl-10 pr-3 py-2.5 text-sm font-mono focus:border-[#00ff66] focus:outline-none text-[#00ff66] placeholder:text-gray-600"
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#00ff66] text-[#050708] font-mono font-bold text-sm rounded-lg hover:bg-[#00ff66]/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#00ff66]/20"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Terminal className="w-4 h-4" />}
              AUTHENTICATE ROOT
            </button>
          </form>
          <div className="mt-6 text-center">
            <Link href="/" className="text-xs font-mono text-gray-500 hover:text-[#00ff66] transition-colors">
              &larr; Return to Public Portfolio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Filter groups
  const proLabWriteups = writeups.filter(w => w.is_pro_lab);
  const activeBoxWriteups = writeups.filter(w => !w.is_pro_lab && !w.is_retired);
  const retiredWriteups = writeups.filter(w => !w.is_pro_lab && w.is_retired);

  return (
    <div className="min-h-screen bg-[#050708] text-white pt-8 pb-16 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Dedicated Admin Header Bar (Completely separate from public Navbar) */}
        <div className="bg-[#0a0f14] border border-[#1b2631] rounded-2xl p-6 mb-8 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#00ff66]/10 border border-[#00ff66]/30 flex items-center justify-center">
                <Terminal className="w-6 h-6 text-[#00ff66]" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-xl font-mono font-bold text-white tracking-wider">
                    NULBYT3 VAULT CONSOLE
                  </h1>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00ff66]/15 text-[#00ff66] border border-[#00ff66]/30">
                    ROOT
                  </span>
                </div>
                <p className="text-xs text-gray-400 font-mono mt-1 flex flex-wrap items-center gap-3">
                  <span>DB: <strong className="text-gray-300">Supabase EU-WEST</strong></span>
                  <span className="text-gray-600">•</span>
                  <span>Host: <strong className="text-gray-300">Vercel Edge</strong></span>
                  <span className="text-gray-600">•</span>
                  <span>Notion: <strong className="text-purple-400">{notionStatus?.workspace || 'HTB MACHINES'}</strong></span>
                </p>
              </div>
            </div>

            {/* Action buttons (Cleanly spaced, no overlap) */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => fetchData()}
                disabled={loading}
                className="px-3.5 py-2 bg-[#0e141a] border border-[#1b2631] hover:border-[#00ff66]/50 text-xs font-mono rounded-lg flex items-center gap-2 text-gray-300 hover:text-white transition-all"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#00ff66]' : ''}`} />
                Refresh
              </button>
              <Link
                href="/writeups"
                target="_blank"
                className="px-3.5 py-2 bg-[#00ff66]/10 border border-[#00ff66]/30 text-[#00ff66] hover:bg-[#00ff66]/20 text-xs font-mono rounded-lg flex items-center gap-2 transition-all font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Live Site
              </Link>
              <button
                onClick={handleLogout}
                className="px-3.5 py-2 bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-xs font-mono rounded-lg transition-all"
              >
                Lock Console
              </button>
            </div>
          </div>
        </div>

        {/* Global Notifications */}
        {message && (
          <div className={`p-4 rounded-xl mb-8 text-sm font-mono border flex items-center justify-between shadow-lg ${
            message.type === 'error' ? 'bg-red-500/10 border-red-500/40 text-red-400' : 'bg-[#00ff66]/10 border-[#00ff66]/40 text-[#00ff66]'
          }`}>
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)} className="text-xs hover:underline ml-4 font-bold">
              DISMISS
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#1b2631] mb-8 gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveTab('passwords')}
            className={`px-4 py-2.5 text-xs font-mono font-bold rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'passwords'
                ? 'border-[#00ff66] text-[#00ff66] bg-[#00ff66]/5'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Key className="w-4 h-4 text-[#00ff66]" />
            PASSWORD VAULT ({proLabWriteups.length + activeBoxWriteups.length})
          </button>

          <button
            onClick={() => setActiveTab('writeups')}
            className={`px-4 py-2.5 text-xs font-mono font-bold rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'writeups'
                ? 'border-[#00ff66] text-[#00ff66] bg-[#00ff66]/5'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            ALL WRITEUPS ({writeups.length})
          </button>

          <button
            onClick={() => setActiveTab('new-writeup')}
            className={`px-4 py-2.5 text-xs font-mono font-bold rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'new-writeup'
                ? 'border-[#00ff66] text-[#00ff66] bg-[#00ff66]/5'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            + POST WRITEUP
          </button>

          <button
            onClick={() => setActiveTab('certs')}
            className={`px-4 py-2.5 text-xs font-mono font-bold rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'certs'
                ? 'border-neon-green text-[#00ff66] bg-[#00ff66]/5'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Award className="w-4 h-4 text-orange-400" />
            CERTIFICATIONS ({certs.length})
          </button>

          <button
            onClick={() => setActiveTab('notes')}
            className={`px-4 py-2.5 text-xs font-mono font-bold rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'notes'
                ? 'border-[#00ff66] text-[#00ff66] bg-[#00ff66]/5'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4 text-cyan-400" />
            TECHNIQUES &amp; NOTES ({notes.length})
          </button>

          <button
            onClick={() => setActiveTab('tools')}
            className={`px-4 py-2.5 text-xs font-mono font-bold rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'tools'
                ? 'border-[#00ff66] text-[#00ff66] bg-[#00ff66]/5'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Wrench className="w-4 h-4 text-yellow-400" />
            TOOLS &amp; SCRIPTS ({tools.length})
          </button>

          <button
            onClick={() => setActiveTab('notion')}
            className={`px-4 py-2.5 text-xs font-mono font-bold rounded-t-lg flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'notion'
                ? 'border-[#00ff66] text-[#00ff66] bg-[#00ff66]/5'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <RefreshCw className="w-4 h-4 text-purple-400" />
            NOTION IMPORT HUB ({notionPages.length})
          </button>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: PASSWORD VAULT (Pro Labs + Active Machines)                       */}
        {/* ========================================================================= */}
        {activeTab === 'passwords' && (
          <div className="space-y-10">
            {/* Section A: HTB Pro Labs */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded bg-purple-500/10 border border-purple-500/30">
                    <Server className="w-4 h-4 text-purple-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-mono font-bold text-white">HTB PRO LABS (LOCKED BY DEFAULT)</h2>
                    <p className="text-xs font-mono text-gray-400">
                      All Pro Lab writeups are locked by default with dedicated passphrases. They never auto-unlock.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-purple-400 font-bold px-2.5 py-1 rounded bg-purple-500/10 border border-purple-500/30">
                  {proLabWriteups.length} LABS
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {proLabWriteups.map((w) => (
                  <div key={w.slug} className="bg-[#0a0f14] border border-purple-500/30 rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-purple-500/15 text-purple-400 border border-purple-500/40 uppercase">
                          ENTERPRISE PRO LAB
                        </span>
                        <span className="text-xs font-mono text-gray-400">{w.difficulty} • {w.points || 100} pts</span>
                      </div>

                      <h3 className="text-base font-mono font-bold text-white mb-1">{w.title}</h3>
                      <p className="text-xs text-gray-400 font-mono mb-4">{w.summary}</p>

                      <div className="bg-[#050708] border border-[#1b2631] rounded-lg p-3 mb-4">
                        <div className="text-[10px] font-mono text-gray-400 uppercase tracking-wider mb-1">
                          Pro Lab Unlock Passphrase:
                        </div>
                        <div className="font-mono text-xs text-purple-400 break-all select-all font-semibold">
                          {w.unlock_password || '(Password set in database)'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-[#1b2631]">
                      <button
                        onClick={() => handleCopyPassword(w.slug, w.unlock_password || '')}
                        disabled={!w.unlock_password}
                        className="flex-1 py-2 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono text-xs rounded-lg flex items-center justify-center gap-1.5 transition-all font-semibold"
                      >
                        {copiedSlug === w.slug ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedSlug === w.slug ? 'COPIED TO CLIPBOARD!' : 'COPY PASSPHRASE'}
                      </button>

                      <Link
                        href={`/writeups/${w.slug}`}
                        target="_blank"
                        className="px-3 py-2 bg-[#0e141a] hover:bg-[#1b2631] border border-[#1b2631] text-gray-300 hover:text-white font-mono text-xs rounded-lg transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}

                {proLabWriteups.length === 0 && (
                  <div className="col-span-2 text-center py-10 bg-[#0a0f14] border border-[#1b2631] rounded-xl">
                    <Server className="w-8 h-8 text-purple-400 mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-mono text-gray-400">No HTB Pro Labs added yet.</p>
                    <button
                      onClick={() => setActiveTab('new-writeup')}
                      className="mt-3 px-4 py-1.5 bg-purple-500/15 border border-purple-500/30 text-purple-400 font-mono text-xs rounded hover:bg-purple-500/25 transition-all"
                    >
                      + Add Pro Lab Writeup
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Section B: Active CTF Machines */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded bg-red-500/10 border border-red-500/30">
                    <Lock className="w-4 h-4 text-red-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-mono font-bold text-white">ACTIVE CTF MACHINES (EARLY ACCESS PASSPHRASE)</h2>
                    <p className="text-xs font-mono text-gray-400">
                      Active machines auto-unlock once retired, or early via these passphrases.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-red-400 font-bold px-2.5 py-1 rounded bg-red-500/10 border border-red-500/30">
                  {activeBoxWriteups.length} ACTIVE
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeBoxWriteups.map((w) => (
                  <div key={w.slug} className="bg-[#0a0f14] border border-red-500/30 rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-red-500/15 text-red-400 border border-red-500/40 uppercase">
                          ACTIVE / SEASONAL BOX
                        </span>
                        <span className="text-xs font-mono text-gray-400">{w.platform} • {w.difficulty}</span>
                      </div>

                      <h3 className="text-base font-mono font-bold text-white mb-1">{w.title}</h3>
                      <p className="text-xs text-gray-400 font-mono mb-4">{w.summary}</p>

                      <div className="bg-[#050708] border border-[#1b2631] rounded-lg p-3 mb-4">
                        <div className="text-[10px] font-mono text-gray-400 uppercase tracking-wider mb-1">
                          Early Access Flag Passphrase:
                        </div>
                        <div className="font-mono text-xs text-[#00ff66] break-all select-all font-semibold">
                          {w.unlock_password || '(Encrypted in DB)'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-[#1b2631]">
                      <button
                        onClick={() => handleCopyPassword(w.slug, w.unlock_password || '')}
                        disabled={!w.unlock_password}
                        className="flex-1 py-2 bg-[#00ff66]/10 hover:bg-[#00ff66]/20 border border-[#00ff66]/40 text-[#00ff66] font-mono text-xs rounded-lg flex items-center justify-center gap-1.5 transition-all font-semibold"
                      >
                        {copiedSlug === w.slug ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedSlug === w.slug ? 'COPIED TO CLIPBOARD!' : 'COPY PASSPHRASE'}
                      </button>

                      <button
                        onClick={() => handleToggleRetirement(w.id, w.is_retired, w.title)}
                        className="px-3 py-2 bg-[#0e141a] hover:bg-[#1b2631] border border-[#1b2631] text-gray-300 hover:text-white font-mono text-xs rounded-lg transition-all"
                        title="Mark as Retired (Public for all)"
                      >
                        Retire
                      </button>

                      <Link
                        href={`/writeups/${w.slug}`}
                        target="_blank"
                        className="px-3 py-2 bg-[#0e141a] hover:bg-[#1b2631] border border-[#1b2631] text-gray-300 hover:text-white font-mono text-xs rounded-lg transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section C: Locked TIL Vault Notes */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded bg-amber-500/10 border border-amber-500/30">
                    <BookOpen className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <h2 className="text-base font-mono font-bold text-white">LOCKED TIL VAULT NOTES</h2>
                    <p className="text-xs font-mono text-gray-400">
                      Passphrase-protected technique notes and red team field intel.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-amber-400 font-bold px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/30">
                  {notes.filter((n: any) => n.isLocked).length} LOCKED
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {notes.filter((n: any) => n.isLocked).map((n: any) => (
                  <div key={n.id} className="bg-[#0a0f14] border border-amber-500/30 rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-amber-500/15 text-amber-400 border border-amber-500/40 uppercase">
                          VAULT NOTE
                        </span>
                        <span className="text-xs font-mono text-gray-400">{n.category} • {n.date}</span>
                      </div>

                      <h3 className="text-base font-mono font-bold text-white mb-1 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                        {n.title}
                      </h3>
                      <p className="text-xs text-gray-400 font-mono mb-4">{n.summary}</p>

                      <div className="bg-[#050708] border border-[#1b2631] rounded-lg p-3 mb-4">
                        <div className="text-[10px] font-mono text-gray-400 uppercase tracking-wider mb-1">
                          Vault Note Passphrase:
                        </div>
                        <div className="font-mono text-xs text-amber-400 break-all select-all font-semibold">
                          {n.unlockPassword || '(Password set in database)'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-[#1b2631]">
                      <button
                        onClick={() => handleCopyPassword(n.id, n.unlockPassword || '')}
                        disabled={!n.unlockPassword}
                        className="flex-1 py-2 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-xs rounded-lg flex items-center justify-center gap-1.5 transition-all font-semibold"
                      >
                        {copiedSlug === n.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedSlug === n.id ? 'COPIED TO CLIPBOARD!' : 'COPY PASSPHRASE'}
                      </button>

                      <Link
                        href={`/til#${n.slug}`}
                        target="_blank"
                        className="px-3 py-2 bg-[#0e141a] hover:bg-[#1b2631] border border-[#1b2631] text-gray-300 hover:text-white font-mono text-xs rounded-lg transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}

                {notes.filter((n: any) => n.isLocked).length === 0 && (
                  <div className="col-span-2 text-center py-10 bg-[#0a0f14] border border-[#1b2631] rounded-xl">
                    <Lock className="w-8 h-8 text-amber-400 mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-mono text-gray-400">No locked vault notes yet.</p>
                    <button
                      onClick={() => setActiveTab('notes')}
                      className="mt-3 px-4 py-1.5 bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono text-xs rounded hover:bg-amber-500/25 transition-all"
                    >
                      + Add Locked Technique Note
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: ALL WRITEUPS (Edit, Retire, Delete)                                */}
        {/* ========================================================================= */}
        {activeTab === 'writeups' && (
          <div className="space-y-4">
            {writeups.map((w) => (
              <div key={w.slug} className="bg-[#0a0f14] border border-[#1b2631] hover:border-[#00ff66]/30 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    {w.is_pro_lab ? (
                      <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-purple-500/15 text-purple-400 border border-purple-500/30">
                        HTB PRO LAB
                      </span>
                    ) : w.is_retired ? (
                      <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/30">
                        RETIRED (PUBLIC)
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-red-500/10 text-red-400 border border-red-500/30">
                        ACTIVE (LOCKED)
                      </span>
                    )}
                    <span className="text-xs font-mono text-gray-400">{w.platform} • {w.difficulty} • {w.os}</span>
                  </div>
                  <h3 className="text-base font-mono font-bold text-white">{w.title}</h3>
                  <p className="text-xs text-gray-400 font-mono line-clamp-1">{w.summary}</p>

                  {/* Vectors & Tags */}
                  <div className="pt-2 border-t border-[#1b2631]/60 space-y-1 text-xs font-mono">
                    <div className="flex items-start gap-2">
                      <span className="text-[#00ff66] font-bold text-[11px] shrink-0">FOOTHOLD:</span>
                      <span className="text-gray-300 text-[11px] line-clamp-1">{w.initial_access_vector || 'Not specified'}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-amber-400 font-bold text-[11px] shrink-0">PRIVESC:</span>
                      <span className="text-gray-300 text-[11px] line-clamp-1">{w.priv_esc_vector || 'Not specified'}</span>
                    </div>
                    {w.tags && w.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(Array.isArray(w.tags) ? w.tags : []).map((t: string) => (
                          <span key={t} className="text-[10px] text-gray-400 bg-[#050708] px-2 py-0.5 rounded border border-[#1b2631]">
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setEditingWriteup({
                      ...w,
                      tags: Array.isArray(w.tags) ? w.tags.join(', ') : (w.tags || ''),
                    })}
                    className="px-3 py-1.5 bg-[#00ff66]/10 hover:bg-[#00ff66]/20 border border-[#00ff66]/30 text-[#00ff66] text-xs font-mono rounded-lg flex items-center gap-1 transition-all"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  {!w.is_pro_lab && (
                    <button
                      onClick={() => handleToggleRetirement(w.id, w.is_retired, w.title)}
                      className="px-3 py-1.5 bg-[#0e141a] hover:bg-[#1b2631] border border-[#1b2631] text-xs font-mono rounded-lg text-gray-300 hover:text-white"
                    >
                      {w.is_retired ? 'Make Active' : 'Retire'}
                    </button>
                  )}
                  <Link
                    href={`/writeups/${w.slug}`}
                    target="_blank"
                    className="px-3 py-1.5 bg-[#0e141a] hover:bg-[#1b2631] border border-[#1b2631] text-xs font-mono rounded-lg text-gray-300 hover:text-white flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </Link>
                  <button
                    onClick={() => handleDeleteWriteup(w.id, w.title)}
                    className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-mono rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: NEW WRITEUP CREATOR                                                */}
        {/* ========================================================================= */}
        {activeTab === 'new-writeup' && (
          <div className="bg-[#0a0f14] border border-[#1b2631] rounded-xl p-8 max-w-4xl">
            <h2 className="text-lg font-mono font-bold text-[#00ff66] mb-1 flex items-center gap-2">
              <Plus className="w-5 h-5" /> POST NEW WRITEUP TO SUPABASE
            </h2>
            <p className="text-xs text-gray-400 font-mono mb-6">
              Create and publish a machine or Pro Lab writeup. It will instantly appear on your site and database.
            </p>

            <form onSubmit={handleCreateWriteup} className="space-y-5">
              {/* Pro Lab Toggle */}
              <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="font-mono text-sm font-bold text-purple-300 flex items-center gap-2">
                    <Server className="w-4 h-4 text-purple-400" />
                    THIS IS AN HTB PRO LAB WRITEUP
                  </div>
                  <p className="text-xs font-mono text-gray-400">
                    Pro Lab writeups are locked by default with dedicated passphrases.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={newWriteup.isProLab}
                  onChange={(e) => {
                    const isLab = e.target.checked;
                    setNewWriteup(prev => ({
                      ...prev,
                      isProLab: isLab,
                      platform: isLab ? 'HTB Pro Lab' : 'HTB',
                      unlockPassword: isLab && !prev.unlockPassword ? handleGeneratePassword(prev.title, true) : prev.unlockPassword,
                    }));
                  }}
                  className="w-5 h-5 accent-purple-500 rounded cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Title / Machine Name *</label>
                  <input
                    type="text"
                    required
                    value={newWriteup.title}
                    onChange={(e) => setNewWriteup({ ...newWriteup, title: e.target.value })}
                    placeholder="e.g. Dante, Cicada, Zephyr, Blackfield"
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Slug (URL identifier)</label>
                  <input
                    type="text"
                    value={newWriteup.slug}
                    onChange={(e) => setNewWriteup({ ...newWriteup, slug: e.target.value })}
                    placeholder="Leave empty to auto-generate"
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Platform</label>
                  <select
                    value={newWriteup.platform}
                    onChange={(e) => setNewWriteup({ ...newWriteup, platform: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  >
                    <option value="HTB">Hack The Box</option>
                    <option value="HTB Pro Lab">HTB Pro Lab</option>
                    <option value="THM">TryHackMe</option>
                    <option value="Proving Grounds">Proving Grounds</option>
                    <option value="Other">Other CTF</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Difficulty</label>
                  <select
                    value={newWriteup.difficulty}
                    onChange={(e) => setNewWriteup({ ...newWriteup, difficulty: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                    <option value="Insane">Insane</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">OS / Architecture</label>
                  <select
                    value={newWriteup.os}
                    onChange={(e) => setNewWriteup({ ...newWriteup, os: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  >
                    <option value="Active Directory">Active Directory</option>
                    <option value="Linux">Linux</option>
                    <option value="Windows">Windows</option>
                    <option value="Multi">Multi-Tier Network</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Tags (Comma-separated)</label>
                <input
                  type="text"
                  value={newWriteup.tags}
                  onChange={(e) => setNewWriteup({ ...newWriteup, tags: e.target.value })}
                  placeholder="Active Directory, Pivoting, Kerberoasting, BloodHound"
                  className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Summary / Executive Overview</label>
                <textarea
                  rows={2}
                  value={newWriteup.summary}
                  onChange={(e) => setNewWriteup({ ...newWriteup, summary: e.target.value })}
                  placeholder="Executive summary of the attack path."
                  className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                />
              </div>

              {/* Passphrase & Status */}
              <div className="p-4 bg-[#050708] border border-[#1b2631] rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono text-[#00ff66] uppercase flex items-center gap-1.5 font-bold">
                    <Key className="w-3.5 h-3.5" /> Unlock Passphrase
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const generated = handleGeneratePassword(newWriteup.title, newWriteup.isProLab);
                      setNewWriteup(prev => ({ ...prev, unlockPassword: generated }));
                    }}
                    className="text-xs font-mono text-[#00ff66] hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" /> Auto-Generate Flag Format
                  </button>
                </div>
                <input
                  type="text"
                  value={newWriteup.unlockPassword}
                  onChange={(e) => setNewWriteup({ ...newWriteup, unlockPassword: e.target.value })}
                  placeholder="e.g. HTB{Dante_ProLab_Enterprise_Pwned!}"
                  className="w-full bg-[#0a0f14] border border-[#00ff66]/40 rounded-lg px-3.5 py-2.5 text-sm font-mono text-[#00ff66] focus:border-[#00ff66] focus:outline-none"
                />
              </div>

              {/* Markdown Content */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                    Preview Content (Shown to everyone)
                  </label>
                  <textarea
                    rows={4}
                    value={newWriteup.previewContent}
                    onChange={(e) => setNewWriteup({ ...newWriteup, previewContent: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg p-3.5 text-xs font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                    Full Content (Exploitation Chain — Server-Gated)
                  </label>
                  <textarea
                    rows={8}
                    value={newWriteup.fullContent}
                    onChange={(e) => setNewWriteup({ ...newWriteup, fullContent: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg p-3.5 text-xs font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#00ff66] text-[#050708] font-mono font-bold text-sm rounded-lg hover:bg-[#00ff66]/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#00ff66]/20"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                PUBLISH WRITEUP TO LIVE DATABASE
              </button>
            </form>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: CERTIFICATIONS (Admin Only)                                        */}
        {/* ========================================================================= */}
        {activeTab === 'certs' && (
          <div className="space-y-8 max-w-5xl">
            {/* Add Certificate Form */}
            <div className="bg-[#0a0f14] border border-[#1b2631] rounded-xl p-6">
              <h2 className="text-base font-mono font-bold text-orange-400 mb-4 flex items-center gap-2">
                <Award className="w-5 h-5" /> ADD NEW CERTIFICATION
              </h2>

              <form onSubmit={handleCreateCert} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Badge Acronym *</label>
                    <input
                      type="text"
                      required
                      value={newCert.name}
                      onChange={(e) => setNewCert({ ...newCert, name: e.target.value })}
                      placeholder="e.g. CRTO, OSCP, BSCP"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Full Certification Name *</label>
                    <input
                      type="text"
                      required
                      value={newCert.fullName}
                      onChange={(e) => setNewCert({ ...newCert, fullName: e.target.value })}
                      placeholder="e.g. Certified Red Team Operator"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Issuer *</label>
                    <input
                      type="text"
                      required
                      value={newCert.issuer}
                      onChange={(e) => setNewCert({ ...newCert, issuer: e.target.value })}
                      placeholder="e.g. Zero-Point Security, OffSec"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Date / Month</label>
                    <input
                      type="text"
                      value={newCert.date}
                      onChange={(e) => setNewCert({ ...newCert, date: e.target.value })}
                      placeholder="e.g. Oct 2024"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Status</label>
                    <select
                      value={newCert.status}
                      onChange={(e) => setNewCert({ ...newCert, status: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    >
                      <option value="earned">Earned</option>
                      <option value="in-progress">In Progress</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Badge Color Hex</label>
                    <input
                      type="text"
                      value={newCert.badgeColor}
                      onChange={(e) => setNewCert({ ...newCert, badgeColor: e.target.value })}
                      placeholder="#00ff66"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Pro Lab Toggle */}
                <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-purple-300 block">
                      HTB PRO LAB CERTIFICATION
                    </span>
                    <span className="text-[11px] font-mono text-gray-400">
                      Flags this credential as an HTB Enterprise Pro Lab completion certificate.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={newCert.isProLab}
                    onChange={(e) => setNewCert({ ...newCert, isProLab: e.target.checked })}
                    className="w-5 h-5 accent-purple-500 rounded cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Associated Writeup Slug (Locked Writeup Link)</label>
                    <input
                      type="text"
                      value={newCert.writeupSlug}
                      onChange={(e) => setNewCert({ ...newCert, writeupSlug: e.target.value })}
                      placeholder="e.g. htb-dante"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-mono text-gray-400 uppercase">Certificate / Badge (Image or PDF)</label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-orange-500/10 border border-orange-500/30 rounded text-orange-400 hover:bg-orange-500/20 text-xs font-mono cursor-pointer transition-all">
                        <Upload className="w-3 h-3" />
                        {uploadingImage ? 'Uploading...' : 'Upload Image / PDF'}
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          disabled={uploadingImage}
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const url = await handleUploadImageFile(file, 'certificates');
                              if (url) {
                                setNewCert(prev => ({ ...prev, badgeImagePath: url }));
                              }
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={newCert.badgeImagePath}
                      onChange={(e) => setNewCert({ ...newCert, badgeImagePath: e.target.value })}
                      placeholder="https://... or /certificates/cert.png"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Skills Covered (Comma separated)</label>
                  <input
                    type="text"
                    value={newCert.skillsCovered}
                    onChange={(e) => setNewCert({ ...newCert, skillsCovered: e.target.value })}
                    placeholder="Cobalt Strike, Kerberos, Lateral Movement"
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={newCert.description}
                    onChange={(e) => setNewCert({ ...newCert, description: e.target.value })}
                    placeholder="Practical examination scope."
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-orange-500 text-black font-mono font-bold text-xs rounded-lg hover:bg-orange-400 transition-all flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> SAVE CERTIFICATION TO LIVE DATABASE
                </button>
              </form>
            </div>

            {/* List of Certs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certs.map((c) => (
                <div key={c.id} className="bg-[#0a0f14] border border-[#1b2631] rounded-xl p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold text-white">{c.name}</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                        c.status === 'earned' ? 'bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/30' : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                      }`}>
                        {c.status}
                      </span>
                      {c.isProLab && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase bg-purple-500/15 text-purple-300 border border-purple-500/40">
                          HTB PRO LAB
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-gray-300">{c.fullName}</p>
                    <p className="text-[11px] font-mono text-gray-500">{c.issuer} • {c.date}</p>
                    {c.writeupSlug && (
                      <p className="text-[11px] font-mono text-purple-400">
                        Writeup: /writeups/{c.writeupSlug}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => setEditingCert(c)}
                      className="p-2 text-gray-400 hover:text-orange-400 transition-colors rounded-lg hover:bg-orange-500/10"
                      title="Edit certificate"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteCert(c.id, c.name)}
                      className="p-2 text-gray-500 hover:text-red-400 transition-colors rounded-lg hover:bg-red-500/10"
                      title="Delete certificate"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: TECHNIQUES & NOTES (TIL)                                             */}
        {/* ========================================================================= */}
        {activeTab === 'notes' && (
          <div className="space-y-8 max-w-5xl">
            {/* Notion Notes Workspace Hub & Quick Import Bar */}
            <div className="bg-[#0a0f14] border border-cyan-500/30 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                    <RefreshCw className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-mono text-sm font-bold text-white flex items-center gap-2">
                      <span>NOTION NOTES WORKSPACE</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                        {notionNotesStatus?.workspace || 'FIELD NOTES'}
                      </span>
                    </h2>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">
                      Separate Notion workspace dedicated to offensive techniques, evasion notes, and field writeups.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isRefreshingNotes}
                    onClick={() => fetchNotionNotes(notionNotesCustomKey)}
                    className="px-3.5 py-1.5 bg-[#121921] hover:bg-cyan-500/15 border border-[#22313f] hover:border-cyan-500/40 text-cyan-400 text-xs font-mono rounded-lg transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingNotes ? 'animate-spin' : ''}`} />
                    {isRefreshingNotes ? 'Refreshing...' : 'Refresh Notes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNotionNotesHub(!showNotionNotesHub)}
                    className="px-3.5 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {showNotionNotesHub ? 'Hide Pages' : `Import Notion Notes (${notionNotesPages.length})`}
                  </button>
                </div>
              </div>

              {/* Notion Notes Custom Token bar (Optional) */}
              <div className="pt-2 border-t border-[#17222c] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 text-xs font-mono">
                <span className="text-gray-400">
                  Integration: <strong className="text-white">{notionNotesStatus?.bot || 'notes-integration'}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    value={notionNotesCustomKey}
                    onChange={(e) => {
                      setNotionNotesCustomKey(e.target.value);
                    }}
                    placeholder="Custom Notion Notes API Key (optional)"
                    className="bg-[#06090c] border border-[#1b2631] rounded px-2.5 py-1 text-xs font-mono text-white placeholder-gray-600 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    disabled={isRefreshingNotes}
                    onClick={() => fetchNotionNotes(notionNotesCustomKey)}
                    className="px-2.5 py-1 bg-cyan-500/20 text-cyan-300 rounded border border-cyan-500/30 hover:bg-cyan-500/30 font-bold transition-all disabled:opacity-50"
                  >
                    {isRefreshingNotes ? 'Connecting...' : 'Connect'}
                  </button>
                </div>
              </div>

              {/* Direct Page Import Bar (Instantly bypasses search latency) */}
              <div className="pt-2 border-t border-[#17222c] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 text-xs font-mono">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                  Direct Import by Notion URL or Page ID (e.g. from your SSFR note):
                </span>
                <div className="flex items-center gap-2 flex-1 max-w-lg">
                  <input
                    type="text"
                    value={directNoteInput}
                    onChange={(e) => setDirectNoteInput(e.target.value)}
                    placeholder="Paste Notion page URL or 32-char ID..."
                    className="flex-1 bg-[#06090c] border border-[#1b2631] rounded px-2.5 py-1 text-xs font-mono text-white placeholder-gray-600 focus:outline-none focus:border-cyan-400"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && directNoteInput.trim()) {
                        fetchNotionNotes(notionNotesCustomKey, directNoteInput.trim());
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={isRefreshingNotes || !directNoteInput.trim()}
                    onClick={() => fetchNotionNotes(notionNotesCustomKey, directNoteInput.trim())}
                    className="px-3 py-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded text-xs transition-all flex items-center gap-1 shrink-0 disabled:opacity-50"
                  >
                    {isRefreshingNotes ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
                    Fetch &amp; Import
                  </button>
                </div>
              </div>

              {/* Expandable Discovered Pages List */}
              {showNotionNotesHub && (
                <div className="pt-3 border-t border-[#17222c] space-y-3">
                  <div className="text-xs font-mono text-gray-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Discovered Pages in Notes Workspace ({notionNotesPages.length})</span>
                    <span className="text-gray-500 text-[11px]">Select a page to configure lock, AI refinement &amp; GIFs</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {notionNotesPages.map((page) => (
                      <div
                        key={page.id}
                        className="p-3.5 rounded-xl bg-[#070b0e] border border-[#1b2631] hover:border-cyan-500/40 flex items-start justify-between gap-3 transition-all"
                      >
                        <div className="min-w-0 space-y-1">
                          <h4 className="font-mono text-xs font-bold text-white truncate">{page.title}</h4>
                          <div className="flex items-center gap-2 text-[10px] font-mono text-gray-400">
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                              {page.category || 'Active Directory'}
                            </span>
                            <span>{page.lastEditedTime ? new Date(page.lastEditedTime).toLocaleDateString() : ''}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedNotionNotePage(page);
                              setNoteImportConfig({
                                title: page.title,
                                slug: (page.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
                                category: page.category || 'Active Directory',
                                tags: page.category || 'Active Directory, CTF',
                                readTime: '4 min read',
                                summary: `${page.title} offensive tradecraft notes and technique breakdown.`,
                                content: '',
                                isLocked: false,
                                unlockPassword: `VAULT{${(page.title || 'Note').replace(/[^a-zA-Z0-9]/g, '')}_${Math.random().toString(16).substring(2, 8).toUpperCase()}!}`,
                              });
                            }}
                            className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-400 text-xs font-mono font-bold transition-all flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Import
                          </button>
                          <a
                            href={page.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-[#0e141a] hover:bg-[#1b2631] border border-[#1b2631] text-gray-400 hover:text-white transition-all"
                            title="Open in Notion"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    ))}

                    {notionNotesPages.length === 0 && (
                      <div className="col-span-2 text-center py-8 rounded-lg bg-[#070b0e] border border-[#1b2631] text-gray-400 text-xs font-mono space-y-1">
                        <p>No pages discovered in Notion Notes workspace yet.</p>
                        <p className="text-gray-500 text-[11px]">Make sure your Notion integration has access to your notes pages or folders.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Add Note Form */}
            <div className="bg-[#0a0f14] border border-[#1b2631] rounded-xl p-6">
              <h2 className="text-base font-mono font-bold text-cyan-400 mb-4 flex items-center gap-2">
                <BookOpen className="w-5 h-5" /> ADD NEW TECHNIQUE NOTE
              </h2>

              <form onSubmit={handleCreateNote} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Title *</label>
                    <input
                      type="text"
                      required
                      value={newNote.title}
                      onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                      placeholder="e.g. RBCD via WebDAV Coercion"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Slug (URL identifier)</label>
                    <input
                      type="text"
                      value={newNote.slug}
                      onChange={(e) => setNewNote({ ...newNote, slug: e.target.value })}
                      placeholder="Leave blank to auto-generate from title"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Category *</label>
                    <input
                      type="text"
                      required
                      value={newNote.category}
                      onChange={(e) => setNewNote({ ...newNote, category: e.target.value })}
                      placeholder="e.g. Active Directory, Web, Pivoting"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Date</label>
                    <input
                      type="text"
                      value={newNote.date}
                      onChange={(e) => setNewNote({ ...newNote, date: e.target.value })}
                      placeholder="YYYY-MM-DD"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Read Time</label>
                    <input
                      type="text"
                      value={newNote.readTime}
                      onChange={(e) => setNewNote({ ...newNote, readTime: e.target.value })}
                      placeholder="e.g. 3 min read"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Tags (Comma-separated)</label>
                  <input
                    type="text"
                    value={newNote.tags}
                    onChange={(e) => setNewNote({ ...newNote, tags: e.target.value })}
                    placeholder="Active Directory, RBCD, Kerberos, WebDAV"
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Summary / Quick Takeaway</label>
                  <textarea
                    rows={2}
                    value={newNote.summary}
                    onChange={(e) => setNewNote({ ...newNote, summary: e.target.value })}
                    placeholder="Brief 1-2 sentence description of the concept or attack path."
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-mono text-gray-400 uppercase">
                      Content (Markdown with Syntax Highlighting &amp; Terminal Blocks) *
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded text-cyan-400 hover:bg-cyan-500/20 text-xs font-mono cursor-pointer transition-all">
                      <ImageIcon className="w-3.5 h-3.5" />
                      {uploadingImage ? 'Uploading image...' : 'Upload & Insert Image'}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImage}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const url = await handleUploadImageFile(file, 'notes');
                            if (url) {
                              setNewNote(prev => ({
                                ...prev,
                                content: prev.content + `\n\n![${file.name.replace(/\.[^/.]+$/, '')}](${url})\n\n`,
                              }));
                            }
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <textarea
                    rows={10}
                    required
                    value={newNote.content}
                    onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                    placeholder="## Technique Breakdown&#10;&#10;Explain the attack, commands, and tradecraft...&#10;&#10;```bash:command&#10;$ nmap -sC -sV target&#10;```"
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg p-3.5 text-xs font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                  <p className="text-[11px] font-mono text-gray-500 mt-1">
                    💡 Click &quot;Upload &amp; Insert Image&quot; to upload screenshots directly to Supabase storage. Markdown image tags will be inserted automatically.
                  </p>
                </div>

                {/* Vault Lock Toggle + Passphrase */}
                <div className={`p-4 rounded-xl border space-y-3 transition-all ${newNote.isLocked ? 'bg-amber-500/5 border-amber-500/40' : 'bg-[#050708] border-[#1b2631]'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Lock className={`w-4 h-4 ${newNote.isLocked ? 'text-amber-400' : 'text-gray-500'}`} />
                      <div>
                        <span className="font-mono text-xs font-bold text-white block">LOCK AS VAULT NOTE?</span>
                        <span className="text-[11px] font-mono text-gray-400">
                          Vault notes require a passphrase to view full content. Title, category, and summary remain visible.
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={newNote.isLocked}
                      onChange={(e) => {
                        const locked = e.target.checked;
                        setNewNote(prev => ({
                          ...prev,
                          isLocked: locked,
                          unlockPassword: locked && !prev.unlockPassword
                            ? `VAULT{${(prev.title || 'Note').replace(/[^a-zA-Z0-9]/g, '')}_${Math.random().toString(16).substring(2, 8).toUpperCase()}!}`
                            : locked ? prev.unlockPassword : '',
                        }));
                      }}
                      className="w-5 h-5 accent-amber-500 rounded cursor-pointer"
                    />
                  </div>

                  {newNote.isLocked && (
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-mono text-amber-400 uppercase font-bold">
                            Vault Passphrase:
                          </label>
                          <button
                            type="button"
                            onClick={() => setNewNote(prev => ({
                              ...prev,
                              unlockPassword: `VAULT{${(prev.title || 'Note').replace(/[^a-zA-Z0-9]/g, '')}_${Math.random().toString(16).substring(2, 8).toUpperCase()}!}`,
                            }))}
                            className="text-[11px] font-mono text-amber-400 hover:underline flex items-center gap-1"
                          >
                            <Sparkles className="w-3 h-3" /> Regenerate
                          </button>
                        </div>
                        <input
                          type="text"
                          value={newNote.unlockPassword}
                          onChange={(e) => setNewNote({ ...newNote, unlockPassword: e.target.value })}
                          placeholder="Enter or auto-generate a vault passphrase"
                          className="w-full bg-[#050708] border border-amber-500/40 rounded-lg px-3 py-2 text-sm font-mono text-amber-400 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-cyan-500 text-black font-mono font-bold text-xs rounded-lg hover:bg-cyan-400 transition-all flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> SAVE TECHNIQUE NOTE TO LIVE DATABASE
                </button>
              </form>
            </div>

            {/* List of Notes */}
            <div className="space-y-3">
              <div className="text-xs font-mono text-gray-400 uppercase tracking-wider">
                Published Techniques ({notes.length})
              </div>
              <div className="grid grid-cols-1 gap-3">
                {notes.map((note) => (
                  <div key={note.id} className={`bg-[#0a0f14] border rounded-xl p-5 flex items-start justify-between gap-4 transition-all ${
                    note.isLocked ? 'border-amber-500/30 hover:border-amber-500/60' : 'border-[#1b2631] hover:border-cyan-500/40'
                  }`}>
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white">{note.title}</span>
                        {note.isLocked && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                            <Lock className="w-3 h-3 text-amber-400" />
                            VAULT LOCKED
                          </span>
                        )}
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                          {note.category}
                        </span>
                        <span className="text-[10px] font-mono text-gray-500">{note.readTime || '3 min'}</span>
                      </div>
                      <p className="text-xs font-mono text-gray-400 line-clamp-2">{note.summary}</p>
                      
                      {note.isLocked && note.unlockPassword && (
                        <div className="flex items-center gap-2 pt-1 text-xs font-mono">
                          <span className="text-gray-500 text-[11px]">Passphrase:</span>
                          <code className="text-[11px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 select-all font-semibold">
                            {note.unlockPassword}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopyPassword(note.id, note.unlockPassword)}
                            className="p-1 text-gray-400 hover:text-white transition-colors"
                            title="Copy passphrase"
                          >
                            {copiedSlug === note.id ? <Check className="w-3.5 h-3.5 text-[#00ff66]" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {note.tags?.map((t: string) => (
                          <span key={t} className="text-[10px] font-mono text-gray-500 bg-[#050708] px-2 py-0.5 rounded border border-[#1b2631]">
                            #{t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={`/til#${note.slug}`}
                        target="_blank"
                        className="p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-[#1b2631]"
                        title="View on site"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => setEditingNote(note)}
                        className="p-2 text-gray-400 hover:text-cyan-400 transition-colors rounded-lg hover:bg-cyan-500/10"
                        title="Edit technique note"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteNote(note.id, note.title)}
                        className="p-2 text-gray-500 hover:text-red-400 transition-colors rounded-lg hover:bg-red-500/10"
                        title="Delete technique note"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: TOOLS & SCRIPTS                                                      */}
        {/* ========================================================================= */}
        {activeTab === 'tools' && (
          <div className="space-y-10 max-w-5xl">
            {/* Add Tool Form */}
            <div className="bg-[#0a0f14] border border-[#1b2631] rounded-xl p-6">
              <h2 className="text-base font-mono font-bold text-yellow-400 flex items-center gap-2 mb-4">
                <Plus className="w-5 h-5" /> ADD NEW SECURITY TOOL / SCRIPT
              </h2>
              <form onSubmit={handleCreateTool} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Tool Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. BackupOperator-Dump"
                      value={newTool.name}
                      onChange={(e) => setNewTool({ ...newTool, name: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Language *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Python, Bash, Go"
                      value={newTool.language}
                      onChange={(e) => setNewTool({ ...newTool, language: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Category
                    </label>
                    <select
                      value={newTool.category}
                      onChange={(e) => setNewTool({ ...newTool, category: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    >
                      <option value="AD Exploitation">AD Exploitation</option>
                      <option value="Network Pivoting">Network Pivoting</option>
                      <option value="Credential Access">Credential Access</option>
                      <option value="Automation">Automation</option>
                      <option value="Recon">Recon</option>
                      <option value="Web Exploitation">Web Exploitation</option>
                      <option value="Post-Exploitation">Post-Exploitation</option>
                      <option value="Utility">Utility</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      GitHub URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://github.com/0xnullc0de/..."
                      value={newTool.githubUrl}
                      onChange={(e) => setNewTool({ ...newTool, githubUrl: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Associated Writeup Slug
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. htb-blackfield"
                      list="writeup-slugs-list"
                      value={newTool.relatedWriteupSlug}
                      onChange={(e) => setNewTool({ ...newTool, relatedWriteupSlug: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                    <datalist id="writeup-slugs-list">
                      {writeups.map((w) => (
                        <option key={w.slug} value={w.slug}>
                          {w.title}
                        </option>
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-3">
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Tags (Comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="Active Directory, PrivEsc, BackupOperators"
                      value={newTool.tags}
                      onChange={(e) => setNewTool({ ...newTool, tags: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      value={newTool.displayOrder}
                      onChange={(e) => setNewTool({ ...newTool, displayOrder: parseInt(e.target.value) || 0 })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                    Description *
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Describe what the tool does, key attack techniques it automates, and operational advantages..."
                    value={newTool.description}
                    onChange={(e) => setNewTool({ ...newTool, description: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg p-3 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2.5 bg-yellow-400 text-black font-mono font-bold text-xs rounded-lg hover:bg-yellow-300 transition-all flex items-center gap-2"
                  >
                    {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    CREATE SECURITY TOOL
                  </button>
                </div>
              </form>
            </div>

            {/* List Existing Tools */}
            <div className="bg-[#0a0f14] border border-[#1b2631] rounded-xl p-6">
              <h2 className="text-base font-mono font-bold text-white flex items-center gap-2 mb-4">
                <Wrench className="w-5 h-5 text-yellow-400" /> ACTIVE SECURITY TOOLS ({tools.length})
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tools.map((tool) => (
                  <div
                    key={tool.id}
                    className="p-4 bg-[#0e141a] border border-[#1b2631] rounded-xl flex flex-col justify-between hover:border-yellow-400/30 transition-all"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-mono font-bold text-white text-sm">{tool.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-yellow-400/10 text-yellow-400 border border-yellow-400/20">
                              {tool.language}
                            </span>
                            <span className="text-[10px] font-mono text-gray-400">{tool.category}</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-gray-500">Order: {tool.displayOrder ?? 0}</span>
                      </div>

                      <p className="text-xs text-gray-400 font-sans line-clamp-3">{tool.description}</p>

                      {tool.tags && tool.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {tool.tags.map((t: string) => (
                            <span key={t} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#050708] border border-[#1b2631] text-gray-400">
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}

                      {tool.relatedWriteupSlug && (
                        <div className="text-[11px] font-mono text-cyan-400 flex items-center gap-1">
                          <Shield className="w-3 h-3" />
                          <span>Writeup: {tool.relatedWriteupSlug}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 mt-3 border-t border-[#1b2631] flex items-center justify-between">
                      {tool.githubUrl ? (
                        <a
                          href={tool.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-mono text-gray-400 hover:text-white flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" /> GitHub
                        </a>
                      ) : (
                        <span className="text-xs font-mono text-gray-600">No Repo Link</span>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditingTool(tool)}
                          className="p-1.5 text-gray-400 hover:text-yellow-400 hover:bg-yellow-400/10 rounded-lg transition-colors"
                          title="Edit Tool"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTool(tool.id, tool.name)}
                          className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                          title="Delete Tool"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: NOTION IMPORT HUB (Selective Import)                                */}
        {/* ========================================================================= */}
        {activeTab === 'notion' && (
          <div className="space-y-8 max-w-5xl">
            {/* Notion Status & Explanation */}
            <div className="bg-[#0a0f14] border border-[#1b2631] rounded-xl p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-base font-mono font-bold text-purple-400 flex items-center gap-2">
                    <RefreshCw className="w-5 h-5" /> NOTION NOTES &amp; SELECTIVE IMPORT
                  </h2>
                  <p className="text-xs text-gray-400 font-mono mt-1">
                    Connected to workspace <strong className="text-white">{notionStatus?.workspace || 'HTB MACHINES'}</strong> under integration <strong className="text-purple-400">{notionStatus?.bot || 'website'}</strong>.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => fetchData()}
                    className="px-4 py-2 bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs font-mono rounded-lg hover:bg-purple-500/25 transition-all flex items-center gap-2"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Refresh Notion Pages
                  </button>
                </div>
              </div>

              {/* Step by step note */}
              <div className="p-4 rounded-lg bg-[#050708] border border-[#1b2631] text-xs font-mono space-y-2">
                <div className="text-purple-300 font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-purple-400" />
                  How to make Easy, Insane, and new notes visible:
                </div>
                <p className="text-gray-400">
                  In your Notion Developers dashboard &rarr; integration <strong className="text-purple-400">website</strong> &rarr; <strong className="text-white">Content access</strong> tab: click <strong className="text-[#00ff66]">&quot;+ Add pages &amp; databases&quot;</strong> and add <strong className="text-white">🟢 Easy</strong> and <strong className="text-white">💥 Insane</strong>. Once added, click <strong className="text-purple-400">&quot;Refresh Notion Pages&quot;</strong> above!
                </p>
                <p className="text-gray-500 text-[11px]">
                  💡 <em>Note:</em> In Notion, <span className="text-amber-400">Hard</span>, <span className="text-yellow-400">Medium</span>, <span className="text-green-400">Easy</span>, and <span className="text-red-400">Insane</span> are category folders. Import individual machine pages inside each folder (e.g. <em>Flight</em>, <em>DARKZERORETURNS</em>) separately.
                </p>
              </div>
            </div>

            {/* Category Filter & Stats */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {['all', 'hard', 'medium', 'easy', 'insane'].map((cat) => {
                  const count = cat === 'all'
                    ? notionPages.filter(p => !p.isContainer).length
                    : notionPages.filter(p => !p.isContainer && p.category?.toLowerCase() === cat).length;
                  const active = notionCategoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setNotionCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                        active
                          ? 'bg-[#00ff66] text-[#050708]'
                          : 'bg-[#0a0f14] border border-[#1b2631] text-gray-400 hover:text-white hover:border-gray-600'
                      }`}
                    >
                      {cat.toUpperCase()} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="text-xs font-mono text-gray-500">
                Showing {notionPages.filter(p => {
                  if (notionCategoryFilter === 'all') return true;
                  return p.category?.toLowerCase() === notionCategoryFilter.toLowerCase();
                }).length} item(s)
              </div>
            </div>

            {/* List of Pages in Notion */}
            <div>
              <div className="space-y-3">
                {notionPages
                  .filter(p => {
                    if (notionCategoryFilter === 'all') return true;
                    return p.category?.toLowerCase() === notionCategoryFilter.toLowerCase();
                  })
                  .map((p) => {
                    if (p.isContainer) {
                      return (
                        <div key={p.id} className="bg-[#050708] border border-[#1b2631] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 opacity-75">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-yellow-400">
                              <Folder className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-sm font-bold text-gray-300">{p.title}</span>
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-gray-800 text-gray-400 border border-gray-700">
                                  CATEGORY FOLDER
                                </span>
                              </div>
                              <p className="text-[11px] font-mono text-gray-500 mt-0.5">
                                Category container — select individual machine writeups below to import
                              </p>
                            </div>
                          </div>
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 bg-[#0e141a] hover:bg-[#1b2631] border border-[#1b2631] rounded-lg text-gray-400 hover:text-white transition-all self-end sm:self-auto"
                            title="Open in Notion"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      );
                    }

                    return (
                      <div key={p.id} className="bg-[#0a0f14] border border-[#1b2631] hover:border-[#00ff66]/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-white">{p.title}</span>
                            {p.category && (
                              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                                p.category.toLowerCase() === 'hard'
                                  ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                                  : p.category.toLowerCase() === 'medium'
                                  ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/30'
                                  : p.category.toLowerCase() === 'easy'
                                  ? 'bg-green-500/10 text-[#00ff66] border border-[#00ff66]/30'
                                  : 'bg-purple-500/10 text-purple-400 border border-purple-500/30'
                              }`}>
                                {p.category.toUpperCase()}
                              </span>
                            )}
                            {p.alreadySynced ? (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/30 flex items-center gap-1">
                                <Check className="w-3 h-3" /> SYNCED ON SITE
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30">
                                NEW IN NOTION
                              </span>
                            )}
                            {p.isProLab && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-purple-500/10 text-purple-400 border border-purple-500/30">
                                PRO LAB
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-gray-500">
                            {p.parentTitle ? `Folder: ${p.parentTitle} • ` : ''}Last edited: {p.lastEditedTime?.split('T')[0] || 'Recently'}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => {
                              setSelectedNotionPage(p);
                              const defaultDiff = ['Easy', 'Medium', 'Hard', 'Insane'].find(
                                d => d.toLowerCase() === p.category?.toLowerCase()
                              ) || 'Medium';
                              setImportConfig({
                                title: p.title,
                                isProLab: false,
                                platform: 'HTB',
                                difficulty: defaultDiff,
                                os: 'Linux',
                                tags: p.category ? `${p.category}, CTF` : 'CTF',
                                summary: `${p.title} walkthrough and machine exploitation report.`,
                                initialAccessVector: '',
                                privEscVector: '',
                                unlockPassword: handleGeneratePassword(p.title, false),
                                content: '',
                              });
                            }}
                            className="px-4 py-2 bg-[#00ff66]/10 hover:bg-[#00ff66]/20 border border-[#00ff66]/30 text-[#00ff66] text-xs font-mono font-bold rounded-lg transition-all flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            {p.alreadySynced ? 'RE-IMPORT / UPDATE' : 'IMPORT TO SITE'}
                          </button>

                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 bg-[#0e141a] hover:bg-[#1b2631] border border-[#1b2631] rounded-lg text-gray-400 hover:text-white transition-all"
                            title="Open in Notion"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  })}

                {notionPages.length === 0 && (
                  <div className="text-center py-10 bg-[#0a0f14] border border-[#1b2631] rounded-xl">
                    <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-mono text-gray-400">No pages shared with integration &quot;website&quot; yet.</p>
                    <p className="text-xs font-mono text-gray-500 mt-1">Share your Notion writeup pages by adding them in Content access under your integration.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: SELECTIVE NOTION PAGE IMPORT                                       */}
        {/* ========================================================================= */}
        {selectedNotionPage && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#0a0f14] border border-[#00ff66]/40 rounded-2xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-[#1b2631] pb-3">
                <div className="flex items-center gap-2.5">
                  <Download className="w-5 h-5 text-[#00ff66]" />
                  <h3 className="font-mono text-base font-bold text-white">
                    IMPORT WRITEUP FROM NOTION
                  </h3>
                </div>
                <button 
                  onClick={() => setSelectedNotionPage(null)}
                  className="text-gray-500 hover:text-white text-xs font-mono font-bold"
                >
                  ✕ CLOSE
                </button>
              </div>

              <div className="space-y-4">
                {/* Pro Lab Checkbox */}
                <div className="p-3.5 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-purple-300 block">
                      IS THIS AN HTB PRO LAB?
                    </span>
                    <span className="text-[11px] font-mono text-gray-400">
                      Pro Labs are locked by default and never auto-retire.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={importConfig.isProLab}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setImportConfig(prev => ({
                        ...prev,
                        isProLab: checked,
                        platform: checked ? 'HTB Pro Lab' : 'HTB',
                        unlockPassword: handleGeneratePassword(prev.title, checked),
                      }));
                    }}
                    className="w-5 h-5 accent-purple-500 rounded cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Title / Machine Name</label>
                  <input
                    type="text"
                    value={importConfig.title}
                    onChange={(e) => setImportConfig({ ...importConfig, title: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                </div>

                {/* AI Refiner Integration */}
                <div className="p-4 rounded-xl bg-[#09110d] border border-[#00ff66]/40 flex flex-col gap-3 shadow-[0_0_15px_rgba(0,255,102,0.08)]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#00ff66]" />
                        <span className="font-mono text-xs font-bold text-white">AI WRITEUP REFINER</span>
                        {importConfig.content ? (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-[#00ff66]/15 text-[#00ff66] border border-[#00ff66]/30 flex items-center gap-1">
                            <Check className="w-3 h-3" /> REFINED NOTES ATTACHED
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                            FREE GEMINI FLASH
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-gray-400 mt-1">
                        Formats raw notes, unifies commands &amp; outputs, and generates clean Red Team documentation.
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={aiRefining}
                      onClick={() => handleTriggerAiRefine(selectedNotionPage.id)}
                      className="px-4 py-2 bg-[#00ff66] hover:bg-[#00ff66]/90 text-black text-xs font-mono font-bold rounded-lg transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-[0_0_15px_rgba(0,255,102,0.2)]"
                    >
                      {aiRefining ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          REFINING WITH AI...
                        </>
                      ) : importConfig.content ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          VIEW COMPARISON / EDIT
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          ⚡ REFINE &amp; COMPARE
                        </>
                      )}
                    </button>
                  </div>

                  {/* Direct In-UI API Key Field */}
                  <div className="pt-2.5 border-t border-[#1b2631]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-gray-400 flex items-center gap-1 shrink-0">
                      <Key className="w-3 h-3 text-[#00ff66]" /> GEMINI KEY:
                    </span>
                    <input
                      type="password"
                      value={adminGeminiKey}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        setAdminGeminiKey(val);
                      }}
                      placeholder="Gemini API Key"
                      className="flex-1 bg-[#040608] border border-[#1b2631] focus:border-[#00ff66]/60 rounded px-2.5 py-1 text-xs font-mono text-[#00ff66] focus:outline-none"
                    />
                  </div>

                  {/* Custom AI Directives / Focus Points */}
                  <div className="pt-2.5 border-t border-[#1b2631]/60 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-gray-300 flex items-center gap-1.5 font-bold uppercase tracking-wider">
                        <MessageSquare className="w-3 h-3 text-[#00ff66]" />
                        CUSTOM AI INSTRUCTIONS &amp; FOCUS POINTS (OPTIONAL):
                      </span>
                      {aiCustomInstructions && (
                        <button
                          type="button"
                          onClick={() => setAiCustomInstructions('')}
                          className="text-[10px] font-mono text-gray-500 hover:text-red-400 transition-colors cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <textarea
                      value={aiCustomInstructions}
                      onChange={(e) => setAiCustomInstructions(e.target.value)}
                      placeholder="e.g. Explain the DPAPI part in detail, clarify why masterkeys were extracted, explain the kiosk breakout routes and why the scanner broke..."
                      rows={2}
                      className="w-full bg-[#040608] border border-[#1b2631] focus:border-[#00ff66]/70 rounded-lg p-2.5 text-xs font-mono text-gray-200 placeholder:text-gray-600 focus:outline-none resize-y transition-all"
                    />
                    <p className="text-[10px] font-mono text-gray-500">
                      💡 Tell Gemini specific techniques, tools, or concepts you want deeply clarified in the walkthrough.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Platform</label>
                    <select
                      value={importConfig.platform}
                      onChange={(e) => setImportConfig({ ...importConfig, platform: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    >
                      <option value="HTB">Hack The Box</option>
                      <option value="HTB Pro Lab">HTB Pro Lab</option>
                      <option value="THM">TryHackMe</option>
                      <option value="Proving Grounds">Proving Grounds</option>
                      <option value="Other">Other CTF</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Difficulty</label>
                    <select
                      value={importConfig.difficulty}
                      onChange={(e) => setImportConfig({ ...importConfig, difficulty: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                      <option value="Insane">Insane</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">OS / Architecture</label>
                    <select
                      value={importConfig.os}
                      onChange={(e) => setImportConfig({ ...importConfig, os: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    >
                      <option value="Linux">Linux</option>
                      <option value="Windows">Windows</option>
                      <option value="Active Directory">Active Directory</option>
                      <option value="Multi">Multi-Tier Network</option>
                    </select>
                  </div>
                </div>

                {/* FOOTHOLD VECTOR */}
                <div>
                  <label className="block text-xs font-mono text-[#00ff66] font-bold uppercase mb-1">
                    Foothold / Initial Access Vector
                  </label>
                  <input
                    type="text"
                    value={importConfig.initialAccessVector}
                    onChange={(e) => setImportConfig({ ...importConfig, initialAccessVector: e.target.value })}
                    placeholder="e.g. Guest access on SMB share revealing svc_apache credentials"
                    className="w-full bg-[#050708] border border-[#1b2631] focus:border-[#00ff66] rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none"
                  />
                  <p className="text-[10px] font-mono text-gray-500 mt-0.5">Appears directly on the writeup card under FOOTHOLD.</p>
                </div>

                {/* PRIVESC VECTOR */}
                <div>
                  <label className="block text-xs font-mono text-amber-400 font-bold uppercase mb-1">
                    Privilege Escalation Vector
                  </label>
                  <input
                    type="text"
                    value={importConfig.privEscVector}
                    onChange={(e) => setImportConfig({ ...importConfig, privEscVector: e.target.value })}
                    placeholder="e.g. SeBackupPrivilege abuse leading to SAM/SYSTEM hive dump"
                    className="w-full bg-[#050708] border border-[#1b2631] focus:border-amber-400 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none"
                  />
                  <p className="text-[10px] font-mono text-gray-500 mt-0.5">Appears directly on the writeup card under PRIVESC.</p>
                </div>

                {/* TAGS */}
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                    Tags (Comma-separated)
                  </label>
                  <input
                    type="text"
                    value={importConfig.tags}
                    onChange={(e) => setImportConfig({ ...importConfig, tags: e.target.value })}
                    placeholder="e.g. Pivoting, Active Directory, Kerberoasting, BloodHound"
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                </div>

                {/* SUMMARY */}
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Summary</label>
                  <textarea
                    rows={2}
                    value={importConfig.summary}
                    onChange={(e) => setImportConfig({ ...importConfig, summary: e.target.value })}
                    placeholder="Brief overview of the machine"
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-mono text-[#00ff66] uppercase font-bold">
                      Unlock Passphrase:
                    </label>
                    <button
                      type="button"
                      onClick={() => setImportConfig(prev => ({ ...prev, unlockPassword: handleGeneratePassword(prev.title, prev.isProLab) }))}
                      className="text-[11px] font-mono text-[#00ff66] hover:underline"
                    >
                      Regenerate Flag
                    </button>
                  </div>
                  <input
                    type="text"
                    value={importConfig.unlockPassword}
                    onChange={(e) => setImportConfig({ ...importConfig, unlockPassword: e.target.value })}
                    className="w-full bg-[#050708] border border-[#00ff66]/40 rounded-lg px-3 py-2 text-sm font-mono text-[#00ff66] focus:border-[#00ff66] focus:outline-none"
                  />
                  <p className="text-[10px] font-mono text-gray-500 mt-1">
                    Saved in your Password Vault so you can retrieve and copy it anytime.
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#1b2631] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedNotionPage(null)}
                  className="px-4 py-2 bg-[#0e141a] border border-[#1b2631] text-xs font-mono rounded-lg text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleImportNotionPage}
                  disabled={loading}
                  className="px-5 py-2 bg-[#00ff66] text-[#050708] font-mono font-bold text-xs rounded-lg hover:bg-[#00ff66]/90 transition-all flex items-center gap-2"
                >
                  {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  IMPORT &amp; REHOST SCREENSHOTS
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: AI WRITEUP REFINER SIDE-BY-SIDE COMPARISON                        */}
        {/* ========================================================================= */}
        {showAiComparisonModal && aiComparison && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[60] flex items-center justify-center p-2 sm:p-6">
            <div className="w-full max-w-7xl h-[92vh] flex flex-col bg-[#070b0e] border border-[#00ff66]/50 rounded-2xl shadow-[0_0_50px_rgba(0,255,102,0.15)] overflow-hidden">
              {/* Top Bar */}
              <div className="px-6 py-4 bg-[#0a1015] border-b border-[#1b2631] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-[#00ff66]/10 border border-[#00ff66]/30 text-[#00ff66]">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-mono text-base font-bold text-white tracking-wide">
                        AI WRITEUP REFINER // SIDE-BY-SIDE COMPARISON
                      </h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/30">
                        GEMINI FLASH
                      </span>
                    </div>
                    <p className="text-xs font-mono text-gray-400 mt-0.5">
                      Target: <span className="text-white font-bold">{importConfig.title}</span> • Review changes, edit the refined output on the right, or accept to attach.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowAiComparisonModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#111923] hover:bg-[#1a2533] border border-[#22313f] text-gray-400 hover:text-white transition-all font-mono text-xs font-bold"
                >
                  ✕ CLOSE
                </button>
              </div>

              {/* Interactive Refinement Instruction Bar */}
              <div className="px-6 py-2.5 bg-[#060a0d] border-b border-[#1b2631] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                <div className="flex items-center gap-1.5 shrink-0 text-gray-400 font-mono text-xs">
                  <MessageSquare className="w-3.5 h-3.5 text-[#00ff66]" />
                  <span className="font-bold text-gray-300 text-[11px] tracking-wider">AI DIRECTIVES:</span>
                </div>
                <input
                  type="text"
                  value={aiCustomInstructions}
                  onChange={(e) => setAiCustomInstructions(e.target.value)}
                  placeholder="Tell AI what to edit or explain (e.g. Explain the DPAPI part in detail, clarify why masterkeys were extracted...)"
                  className="flex-1 bg-[#090e13] border border-[#1b2631] focus:border-[#00ff66]/60 rounded-lg px-3 py-1.5 text-xs font-mono text-white placeholder-gray-600 focus:outline-none transition-all"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !aiRefining && selectedNotionPage) {
                      handleTriggerAiRefine(selectedNotionPage.id, aiCustomInstructions);
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={aiRefining || !selectedNotionPage}
                  onClick={() => selectedNotionPage && handleTriggerAiRefine(selectedNotionPage.id, aiCustomInstructions)}
                  className="px-3.5 py-1.5 bg-[#00ff66] hover:bg-[#00ff66]/90 disabled:opacity-50 text-black text-xs font-mono font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-[0_0_12px_rgba(0,255,102,0.2)]"
                >
                  {aiRefining ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      REFINING...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      ⚡ RE-REFINE
                    </>
                  )}
                </button>
              </div>

              {/* Side-by-Side Comparison Body */}
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#1b2631] overflow-hidden">
                {/* Left Panel: Raw Notion Notes */}
                <div className="flex flex-col h-full bg-[#050709] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#090d12] border-b border-[#1b2631] flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gray-400" />
                      <span className="text-xs font-mono font-bold text-gray-300">
                        ORIGINAL NOTION NOTES
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#111923] text-gray-400 border border-[#1b2631]">
                        {(aiComparison.raw.match(/!\[.*?\]\(.*?\)/g) || []).length} images
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-gray-500 hidden sm:inline">
                        {aiComparison.raw.length} chars
                      </span>
                      <div className="flex rounded-lg border border-[#1b2631] bg-[#05080c] p-0.5">
                        <button
                          type="button"
                          onClick={() => setComparisonLeftView('preview')}
                          className={`px-2.5 py-1 text-[11px] font-mono rounded font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                            comparisonLeftView === 'preview'
                              ? 'bg-[#00ff66]/20 text-[#00ff66] border border-[#00ff66]/40'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          <Eye className="w-3 h-3" /> VISUAL
                        </button>
                        <button
                          type="button"
                          onClick={() => setComparisonLeftView('raw')}
                          className={`px-2.5 py-1 text-[11px] font-mono rounded font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                            comparisonLeftView === 'raw'
                              ? 'bg-[#1b2631] text-white border border-[#2c3e50]'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          <Code2 className="w-3 h-3" /> RAW
                        </button>
                      </div>
                    </div>
                  </div>

                  {comparisonLeftView === 'preview' ? (
                    <div className="flex-1 p-5 overflow-y-auto bg-[#070b0e] select-text">
                      <MarkdownRenderer content={aiComparison.raw} />
                    </div>
                  ) : (
                    <div className="flex-1 p-4 overflow-y-auto font-mono text-xs leading-relaxed text-gray-300 whitespace-pre-wrap select-text selection:bg-[#00ff66]/20">
                      {aiComparison.raw || 'No raw notes found in Notion page.'}
                    </div>
                  )}
                </div>

                {/* Right Panel: AI Refined Notes (Visual Preview or Editable) */}
                <div className="flex flex-col h-full bg-[#060a0d] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#09120e] border-b border-[#00ff66]/20 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#00ff66]" />
                      <span className="text-xs font-mono font-bold text-[#00ff66]">
                        REFINED WALKTHROUGH
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/30">
                        {((importConfig.content || '').match(/!\[.*?\]\(.*?\)/g) || []).length} images
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-gray-400 hidden sm:inline">
                        {importConfig.content?.length || 0} chars
                      </span>
                      <div className="flex rounded-lg border border-[#1b2631] bg-[#05080c] p-0.5">
                        <button
                          type="button"
                          onClick={() => setComparisonRightView('preview')}
                          className={`px-2.5 py-1 text-[11px] font-mono rounded font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                            comparisonRightView === 'preview'
                              ? 'bg-[#00ff66]/20 text-[#00ff66] border border-[#00ff66]/40'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          <Eye className="w-3 h-3" /> VISUAL
                        </button>
                        <button
                          type="button"
                          onClick={() => setComparisonRightView('edit')}
                          className={`px-2.5 py-1 text-[11px] font-mono rounded font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                            comparisonRightView === 'edit'
                              ? 'bg-[#1b2631] text-white border border-[#2c3e50]'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          <Edit3 className="w-3 h-3" /> EDIT
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(importConfig.content || '');
                          alert('Refined writeup copied to clipboard!');
                        }}
                        className="px-2 py-1 rounded bg-[#111e17] hover:bg-[#182d22] border border-[#00ff66]/30 text-[10px] font-mono text-[#00ff66] flex items-center gap-1 cursor-pointer"
                        title="Copy refined text"
                      >
                        <Copy className="w-3 h-3" /> COPY
                      </button>
                    </div>
                  </div>

                  {comparisonRightView === 'preview' ? (
                    <div className="flex-1 p-5 overflow-y-auto bg-[#070b0e] select-text">
                      {importConfig.content ? (
                        <MarkdownRenderer content={importConfig.content} />
                      ) : (
                        <div className="text-gray-500 font-mono text-xs italic p-4">
                          Refined markdown will appear here...
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex-1 p-2 flex flex-col overflow-hidden">
                      <textarea
                        value={importConfig.content}
                        onChange={(e) => setImportConfig({ ...importConfig, content: e.target.value })}
                        className="w-full flex-1 bg-[#040608] border border-[#1b2631] focus:border-[#00ff66]/50 rounded-xl p-4 font-mono text-xs leading-relaxed text-[#e6edf3] focus:outline-none resize-none selection:bg-[#00ff66]/30"
                        placeholder="Refined markdown will appear here..."
                        spellCheck={false}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Controls */}
              <div className="px-6 py-3.5 bg-[#0a1015] border-t border-[#1b2631] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                <p className="text-xs font-mono text-gray-500 text-center sm:text-left">
                  💡 You can edit directly in the right panel. Accepting will attach these refined notes to your site import.
                </p>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setImportConfig((prev) => ({ ...prev, content: '' }));
                      setShowAiComparisonModal(false);
                    }}
                    className="px-4 py-2 bg-[#121921] hover:bg-[#1a2533] border border-[#1b2631] text-xs font-mono rounded-lg text-gray-400 hover:text-white transition-all cursor-pointer"
                  >
                    Discard Refinement (Keep Raw)
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setShowAiComparisonModal(false)}
                    className="px-5 py-2 bg-[#00ff66] hover:bg-[#00ff66]/90 text-black font-mono font-bold text-xs rounded-lg transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(0,255,102,0.3)] cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    ACCEPT REFINED NOTES &amp; CONTINUE
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: SELECTIVE NOTION NOTE IMPORT                                       */}
        {/* ========================================================================= */}
        {selectedNotionNotePage && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#0a0f14] border border-cyan-500/40 rounded-2xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-[#1b2631] pb-3">
                <div className="flex items-center gap-2.5">
                  <Download className="w-5 h-5 text-cyan-400" />
                  <h3 className="font-mono text-base font-bold text-white">
                    IMPORT NOTE FROM NOTION WORKSPACE
                  </h3>
                </div>
                <button 
                  onClick={() => setSelectedNotionNotePage(null)}
                  className="text-gray-500 hover:text-white text-xs font-mono font-bold"
                >
                  ✕ CLOSE
                </button>
              </div>

              <div className="space-y-4">
                {/* Vault Lock Toggle */}
                <div className={`p-3.5 rounded-xl border flex items-center justify-between transition-all ${
                  noteImportConfig.isLocked ? 'bg-amber-500/10 border-amber-500/40' : 'bg-[#050708] border-[#1b2631]'
                }`}>
                  <div>
                    <span className="font-mono text-xs font-bold text-white flex items-center gap-1.5">
                      <Lock className={`w-3.5 h-3.5 ${noteImportConfig.isLocked ? 'text-amber-400' : 'text-gray-400'}`} />
                      LOCK IN CONFIDENTIAL VAULT?
                    </span>
                    <span className="text-[11px] font-mono text-gray-400 block mt-0.5">
                      Vault notes require a passphrase to view full content. Title and summary remain visible.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={noteImportConfig.isLocked}
                    onChange={(e) => {
                      const locked = e.target.checked;
                      setNoteImportConfig(prev => ({
                        ...prev,
                        isLocked: locked,
                        unlockPassword: locked && !prev.unlockPassword
                          ? `VAULT{${(prev.title || 'Note').replace(/[^a-zA-Z0-9]/g, '')}_${Math.random().toString(16).substring(2, 8).toUpperCase()}!}`
                          : locked ? prev.unlockPassword : '',
                      }));
                    }}
                    className="w-5 h-5 accent-amber-500 rounded cursor-pointer"
                  />
                </div>

                {/* Passphrase field if locked */}
                {noteImportConfig.isLocked && (
                  <div className="bg-[#050708] border border-amber-500/40 rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-mono text-amber-400 uppercase font-bold flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5" /> Vault Unlock Passphrase:
                      </label>
                      <button
                        type="button"
                        onClick={() => setNoteImportConfig(prev => ({
                          ...prev,
                          unlockPassword: `VAULT{${(prev.title || 'Note').replace(/[^a-zA-Z0-9]/g, '')}_${Math.random().toString(16).substring(2, 8).toUpperCase()}!}`,
                        }))}
                        className="text-[11px] font-mono text-amber-400 hover:underline flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" /> Regenerate Passphrase
                      </button>
                    </div>
                    <input
                      type="text"
                      value={noteImportConfig.unlockPassword}
                      onChange={(e) => setNoteImportConfig({ ...noteImportConfig, unlockPassword: e.target.value })}
                      className="w-full bg-[#080d12] border border-amber-500/40 rounded-lg px-3 py-2 text-sm font-mono text-amber-400 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                )}

                {/* AI Note Refiner Section (Placed at top for easy 1-click Auto-Fill) */}
                <div className="p-4 rounded-xl bg-[#09110d] border border-cyan-500/40 flex flex-col gap-3 shadow-[0_0_15px_rgba(6,182,212,0.1)]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-cyan-400" />
                        <span className="font-mono text-xs font-bold text-white">AI NOTE REFINER &amp; AUTO-FILL</span>
                        {noteImportConfig.content ? (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 flex items-center gap-1">
                            <Check className="w-3 h-3" /> ALL SPACES AUTO-FILLED
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                            GEMINI FLASH
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-gray-400 mt-1">
                        Click below to have AI analyze your Notion note, keep all GIFs, and automatically fill out the Title, Category, Tags, Read Time, and Summary.
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isNoteRefining}
                      onClick={() => handleTriggerNoteAiRefine(selectedNotionNotePage.id)}
                      className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-mono font-bold rounded-lg transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-[0_0_15px_rgba(6,182,212,0.25)]"
                    >
                      {isNoteRefining ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ANALYZING &amp; AUTO-FILLING...
                        </>
                      ) : noteImportConfig.content ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          VIEW REFINED NOTE
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          ⚡ AUTO-FILL &amp; REFINE WITH AI
                        </>
                      )}
                    </button>
                  </div>

                  <div className="pt-2 border-t border-[#1b2631]">
                    <label className="block text-[11px] font-mono text-gray-400 mb-1">
                      Directives for AI (Optional):
                    </label>
                    <input
                      type="text"
                      value={noteCustomDirectives}
                      onChange={(e) => setNoteCustomDirectives(e.target.value)}
                      placeholder="e.g. Focus on SSRF bypasses, mention AWS IMDSv2 vs IMDSv1..."
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-1.5 text-xs font-mono text-white placeholder-gray-600 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-mono text-gray-400 uppercase">Technique Title</label>
                    <span className="text-[10px] font-mono text-cyan-400">✨ AI Auto-fills this</span>
                  </div>
                  <input
                    type="text"
                    value={noteImportConfig.title}
                    onChange={(e) => setNoteImportConfig({ ...noteImportConfig, title: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Slug</label>
                    <input
                      type="text"
                      value={noteImportConfig.slug}
                      onChange={(e) => setNoteImportConfig({ ...noteImportConfig, slug: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Category</label>
                    <input
                      type="text"
                      value={noteImportConfig.category}
                      onChange={(e) => setNoteImportConfig({ ...noteImportConfig, category: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Tags (Comma-separated)</label>
                    <input
                      type="text"
                      value={noteImportConfig.tags}
                      onChange={(e) => setNoteImportConfig({ ...noteImportConfig, tags: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Read Time</label>
                    <input
                      type="text"
                      value={noteImportConfig.readTime}
                      onChange={(e) => setNoteImportConfig({ ...noteImportConfig, readTime: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-mono text-gray-400 uppercase">Summary / Teaser</label>
                    <span className="text-[10px] font-mono text-cyan-400">✨ AI Auto-fills this</span>
                  </div>
                  <textarea
                    rows={2}
                    value={noteImportConfig.summary}
                    onChange={(e) => setNoteImportConfig({ ...noteImportConfig, summary: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-xs font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                {/* Content Editor */}
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                    Content (Markdown)
                  </label>
                  <textarea
                    rows={8}
                    value={noteImportConfig.content}
                    onChange={(e) => setNoteImportConfig({ ...noteImportConfig, content: e.target.value })}
                    placeholder="Click 'AUTO-FILL & REFINE WITH AI' above to generate the full breakdown with GIFs preserved..."
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg p-3 text-xs font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#1b2631] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedNotionNotePage(null)}
                  className="px-4 py-2 bg-[#0e141a] border border-[#1b2631] text-xs font-mono rounded-lg text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleImportNotionNote}
                  disabled={loading}
                  className="px-5 py-2 bg-cyan-500 text-black font-mono font-bold text-xs rounded-lg hover:bg-cyan-400 transition-all flex items-center gap-2"
                >
                  {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  IMPORT NOTE &amp; REHOST GIFS
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: AI NOTE REFINER COMPARISON (GIFs & Mentor Style)                   */}
        {/* ========================================================================= */}
        {showNoteAiModal && noteAiComparison && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[60] flex items-center justify-center p-2 sm:p-6">
            <div className="w-full max-w-7xl h-[92vh] flex flex-col bg-[#070b0e] border border-cyan-500/50 rounded-2xl shadow-[0_0_50px_rgba(6,182,212,0.15)] overflow-hidden">
              {/* Top Bar */}
              <div className="px-6 py-4 bg-[#0a1015] border-b border-[#1b2631] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-mono text-base font-bold text-white tracking-wide">
                        AI NOTE REFINER // RAW VS ENJOYABLE TECHNICAL BREAKDOWN
                      </h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                        GIFS PRESERVED
                      </span>
                    </div>
                    <p className="text-xs font-mono text-gray-400 mt-0.5">
                      Note: <span className="text-white font-bold">{noteImportConfig.title}</span> • Engaging senior red team mentor style, unabridged technical tradecraft.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowNoteAiModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#111923] hover:bg-[#1a2533] border border-[#22313f] text-gray-400 hover:text-white transition-all font-mono text-xs font-bold"
                >
                  ✕ CLOSE
                </button>
              </div>

              {/* Directives Re-Refine Bar */}
              <div className="px-6 py-2.5 bg-[#060a0d] border-b border-[#1b2631] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                <div className="flex items-center gap-1.5 shrink-0 text-gray-400 font-mono text-xs">
                  <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="font-bold text-gray-300 text-[11px] tracking-wider">AI NOTE DIRECTIVES:</span>
                </div>
                <input
                  type="text"
                  value={noteCustomDirectives}
                  onChange={(e) => setNoteCustomDirectives(e.target.value)}
                  placeholder="Tell AI what to edit or explain (e.g. explain the DPAPI part in detail, emphasize LOLBAS execution...)"
                  className="flex-1 bg-[#090e13] border border-[#1b2631] focus:border-cyan-400/60 rounded-lg px-3 py-1.5 text-xs font-mono text-white placeholder-gray-600 focus:outline-none transition-all"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isNoteRefining && selectedNotionNotePage) {
                      handleTriggerNoteAiRefine(selectedNotionNotePage.id, noteCustomDirectives);
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={isNoteRefining || !selectedNotionNotePage}
                  onClick={() => selectedNotionNotePage && handleTriggerNoteAiRefine(selectedNotionNotePage.id, noteCustomDirectives)}
                  className="px-4 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-mono font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 shrink-0"
                >
                  {isNoteRefining ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  RE-REFINE
                </button>
              </div>

              {/* Side-by-side Panels */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#1b2631] overflow-hidden">
                {/* Left Panel: Raw Notion Content */}
                <div className="flex flex-col h-full overflow-hidden bg-[#05070a]">
                  <div className="px-4 py-2 bg-[#090e13] border-b border-[#1b2631] text-xs font-mono font-bold text-gray-400 flex items-center justify-between">
                    <span>RAW NOTION CONTENT</span>
                  </div>
                  <div className="flex-1 p-5 overflow-y-auto font-mono text-xs text-gray-400 whitespace-pre-wrap select-text">
                    {noteAiComparison.raw}
                  </div>
                </div>

                {/* Right Panel: AI Refined Note */}
                <div className="flex flex-col h-full overflow-hidden bg-[#070b0e]">
                  <div className="px-4 py-2 bg-[#090e13] border-b border-[#1b2631] text-xs font-mono font-bold text-cyan-400 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> REFINED TECHNICAL NOTE &bull; PREVIEW
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(noteImportConfig.content || noteAiComparison.refined);
                        alert('Refined note copied to clipboard!');
                      }}
                      className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 text-[10px] hover:bg-cyan-500/20"
                    >
                      Copy Markdown
                    </button>
                  </div>
                  <div className="flex-1 p-5 overflow-y-auto select-text">
                    <MarkdownRenderer content={noteImportConfig.content || noteAiComparison.refined} />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-3.5 bg-[#0a1015] border-t border-[#1b2631] flex items-center justify-between shrink-0">
                <span className="text-xs font-mono text-gray-500">
                  Accepting will attach this refined note to your import configuration.
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowNoteAiModal(false)}
                    className="px-4 py-2 bg-[#121921] hover:bg-[#1a2533] border border-[#1b2631] text-xs font-mono rounded-lg text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNoteImportConfig(prev => ({
                        ...prev,
                        content: noteAiComparison.refined,
                      }));
                      setShowNoteAiModal(false);
                    }}
                    className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-mono font-bold text-xs rounded-lg flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" /> ACCEPT REFINED NOTE
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: EDIT EXISTING WRITEUP                                              */}
        {/* ========================================================================= */}
        {editingWriteup && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0a0f14] border border-[#00ff66]/40 rounded-2xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-[#1b2631] pb-3">
                <div className="flex items-center gap-2.5">
                  <Edit3 className="w-5 h-5 text-[#00ff66]" />
                  <h3 className="font-mono text-base font-bold text-white">
                    EDIT WRITEUP: {editingWriteup.title}
                  </h3>
                </div>
                <button 
                  onClick={() => setEditingWriteup(null)}
                  className="text-gray-500 hover:text-white text-xs font-mono font-bold"
                >
                  ✕ CLOSE
                </button>
              </div>

              <form onSubmit={handleUpdateWriteup} className="space-y-4">
                {/* Pro Lab Toggle */}
                <div className="p-3.5 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-purple-300 block">
                      HTB PRO LAB
                    </span>
                    <span className="text-[11px] font-mono text-gray-400">
                      Pro Labs are locked by default and require custom passphrase.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(editingWriteup.is_pro_lab)}
                    onChange={(e) => setEditingWriteup({ ...editingWriteup, is_pro_lab: e.target.checked })}
                    className="w-5 h-5 accent-purple-500 rounded cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Title</label>
                    <input
                      type="text"
                      value={editingWriteup.title || ''}
                      onChange={(e) => setEditingWriteup({ ...editingWriteup, title: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Platform</label>
                    <select
                      value={editingWriteup.platform || 'HTB'}
                      onChange={(e) => setEditingWriteup({ ...editingWriteup, platform: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    >
                      <option value="HTB">Hack The Box</option>
                      <option value="HTB Pro Lab">HTB Pro Lab</option>
                      <option value="THM">TryHackMe</option>
                      <option value="Proving Grounds">Proving Grounds</option>
                      <option value="Other">Other CTF</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Difficulty</label>
                    <select
                      value={editingWriteup.difficulty || 'Medium'}
                      onChange={(e) => setEditingWriteup({ ...editingWriteup, difficulty: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                      <option value="Insane">Insane</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">OS / Architecture</label>
                    <select
                      value={editingWriteup.os || 'Linux'}
                      onChange={(e) => setEditingWriteup({ ...editingWriteup, os: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                    >
                      <option value="Linux">Linux</option>
                      <option value="Windows">Windows</option>
                      <option value="Active Directory">Active Directory</option>
                      <option value="Multi">Multi-Tier Network</option>
                    </select>
                  </div>
                </div>

                {/* FOOTHOLD VECTOR */}
                <div>
                  <label className="block text-xs font-mono text-[#00ff66] font-bold uppercase mb-1">
                    Foothold / Initial Access Vector *
                  </label>
                  <input
                    type="text"
                    value={editingWriteup.initial_access_vector || ''}
                    onChange={(e) => setEditingWriteup({ ...editingWriteup, initial_access_vector: e.target.value })}
                    placeholder="e.g. Anonymous SMB share access revealing svc credentials"
                    className="w-full bg-[#050708] border border-[#1b2631] focus:border-[#00ff66] rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none"
                  />
                  <p className="text-[10px] font-mono text-gray-500 mt-0.5">Displayed prominently on the writeup card under FOOTHOLD.</p>
                </div>

                {/* PRIVESC VECTOR */}
                <div>
                  <label className="block text-xs font-mono text-amber-400 font-bold uppercase mb-1">
                    Privilege Escalation Vector *
                  </label>
                  <input
                    type="text"
                    value={editingWriteup.priv_esc_vector || ''}
                    onChange={(e) => setEditingWriteup({ ...editingWriteup, priv_esc_vector: e.target.value })}
                    placeholder="e.g. SeBackupPrivilege abuse leading to SYSTEM hash dump"
                    className="w-full bg-[#050708] border border-[#1b2631] focus:border-amber-400 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none"
                  />
                  <p className="text-[10px] font-mono text-gray-500 mt-0.5">Displayed prominently on the writeup card under PRIVESC.</p>
                </div>

                {/* TAGS */}
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                    Tags (Comma-separated)
                  </label>
                  <input
                    type="text"
                    value={editingWriteup.tags || ''}
                    onChange={(e) => setEditingWriteup({ ...editingWriteup, tags: e.target.value })}
                    placeholder="e.g. Pivoting, Active Directory, Kerberoasting, BloodHound"
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                  <p className="text-[10px] font-mono text-gray-500 mt-0.5">Rendered as badge tags (e.g. #Pivoting, #ActiveDirectory).</p>
                </div>

                {/* SUMMARY */}
                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Summary</label>
                  <textarea
                    rows={2}
                    value={editingWriteup.summary || ''}
                    onChange={(e) => setEditingWriteup({ ...editingWriteup, summary: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-[#00ff66] focus:outline-none"
                  />
                </div>

                {/* UNLOCK PASSWORD */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-mono text-[#00ff66] uppercase font-bold">
                      Unlock Passphrase
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditingWriteup({ ...editingWriteup, unlock_password: handleGeneratePassword(editingWriteup.title, editingWriteup.is_pro_lab) })}
                      className="text-[11px] font-mono text-[#00ff66] hover:underline"
                    >
                      Generate Flag
                    </button>
                  </div>
                  <input
                    type="text"
                    value={editingWriteup.unlock_password || ''}
                    onChange={(e) => setEditingWriteup({ ...editingWriteup, unlock_password: e.target.value })}
                    placeholder="Leave empty or set flag password"
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-[#00ff66] focus:border-[#00ff66] focus:outline-none"
                  />
                </div>

                <div className="pt-3 border-t border-[#1b2631] flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingWriteup(null)}
                    className="px-4 py-2 bg-[#0e141a] border border-[#1b2631] text-xs font-mono rounded-lg text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 bg-[#00ff66] text-[#050708] font-mono font-bold text-xs rounded-lg hover:bg-[#00ff66]/90 transition-all flex items-center gap-2"
                  >
                    {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    SAVE CHANGES
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: EDIT CERTIFICATION                                                 */}
        {/* ========================================================================= */}
        {editingCert && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0a0f14] border border-orange-500/40 rounded-2xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-[#1b2631] pb-3">
                <div className="flex items-center gap-2.5">
                  <Award className="w-5 h-5 text-orange-400" />
                  <h3 className="font-mono text-base font-bold text-white">
                    EDIT CERTIFICATION: {editingCert.name}
                  </h3>
                </div>
                <button
                  onClick={() => setEditingCert(null)}
                  className="text-gray-500 hover:text-white text-xs font-mono font-bold"
                >
                  ✕ CLOSE
                </button>
              </div>

              <form onSubmit={handleUpdateCert} className="space-y-4">
                {/* Pro Lab Toggle */}
                <div className="p-3.5 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-purple-300 block">
                      HTB PRO LAB CERTIFICATE
                    </span>
                    <span className="text-[11px] font-mono text-gray-400">
                      Show in Pro Labs tab with link to locked writeup.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(editingCert.isProLab)}
                    onChange={(e) => setEditingCert({ ...editingCert, isProLab: e.target.checked })}
                    className="w-5 h-5 accent-purple-500 rounded cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Badge Acronym *</label>
                    <input
                      type="text"
                      required
                      value={editingCert.name || ''}
                      onChange={(e) => setEditingCert({ ...editingCert, name: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-orange-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={editingCert.fullName || ''}
                      onChange={(e) => setEditingCert({ ...editingCert, fullName: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-orange-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Issuer *</label>
                    <input
                      type="text"
                      required
                      value={editingCert.issuer || ''}
                      onChange={(e) => setEditingCert({ ...editingCert, issuer: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-orange-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Date</label>
                    <input
                      type="text"
                      value={editingCert.date || ''}
                      onChange={(e) => setEditingCert({ ...editingCert, date: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-orange-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Status</label>
                    <select
                      value={editingCert.status || 'earned'}
                      onChange={(e) => setEditingCert({ ...editingCert, status: e.target.value as any })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-orange-400 focus:outline-none"
                    >
                      <option value="earned">Earned</option>
                      <option value="in-progress">In Progress</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Badge Color Hex</label>
                    <input
                      type="text"
                      value={editingCert.badgeColor || '#00ff66'}
                      onChange={(e) => setEditingCert({ ...editingCert, badgeColor: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-orange-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Writeup Slug (Locked Writeup)</label>
                    <input
                      type="text"
                      value={editingCert.writeupSlug || ''}
                      onChange={(e) => setEditingCert({ ...editingCert, writeupSlug: e.target.value })}
                      placeholder="e.g. htb-dante"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-orange-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-mono text-gray-400 uppercase">Certificate / Badge (Image or PDF)</label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-orange-500/10 border border-orange-500/30 rounded text-orange-400 hover:bg-orange-500/20 text-xs font-mono cursor-pointer transition-all">
                        <Upload className="w-3 h-3" />
                        {uploadingImage ? 'Uploading...' : 'Upload Image / PDF'}
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          disabled={uploadingImage}
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const url = await handleUploadImageFile(file, 'certificates');
                              if (url) {
                                setEditingCert((prev: any) => prev ? ({ ...prev, badgeImagePath: url }) : null);
                              }
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={editingCert.badgeImagePath || ''}
                      onChange={(e) => setEditingCert({ ...editingCert, badgeImagePath: e.target.value })}
                      placeholder="https://... or /certificates/cert.png"
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-orange-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Skills Covered (Comma separated)</label>
                  <input
                    type="text"
                    value={Array.isArray(editingCert.skillsCovered) ? editingCert.skillsCovered.join(', ') : (editingCert.skillsCovered || '')}
                    onChange={(e) => setEditingCert({ ...editingCert, skillsCovered: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-orange-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={editingCert.description || ''}
                    onChange={(e) => setEditingCert({ ...editingCert, description: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-orange-400 focus:outline-none"
                  />
                </div>

                <div className="pt-3 border-t border-[#1b2631] flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingCert(null)}
                    className="px-4 py-2 bg-[#0e141a] border border-[#1b2631] text-xs font-mono rounded-lg text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 bg-orange-500 text-black font-mono font-bold text-xs rounded-lg hover:bg-orange-400 transition-all flex items-center gap-2"
                  >
                    {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    SAVE CHANGES
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: EDIT TECHNIQUE NOTE                                                */}
        {/* ========================================================================= */}
        {editingNote && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0a0f14] border border-cyan-500/40 rounded-2xl p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-[#1b2631] pb-3">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-5 h-5 text-cyan-400" />
                  <h3 className="font-mono text-base font-bold text-white">
                    EDIT TECHNIQUE: {editingNote.title}
                  </h3>
                </div>
                <button
                  onClick={() => setEditingNote(null)}
                  className="text-gray-500 hover:text-white text-xs font-mono font-bold"
                >
                  ✕ CLOSE
                </button>
              </div>

              <form onSubmit={handleUpdateNote} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Title *</label>
                    <input
                      type="text"
                      required
                      value={editingNote.title || ''}
                      onChange={(e) => setEditingNote({ ...editingNote, title: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Slug</label>
                    <input
                      type="text"
                      value={editingNote.slug || ''}
                      onChange={(e) => setEditingNote({ ...editingNote, slug: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Category *</label>
                    <input
                      type="text"
                      required
                      value={editingNote.category || ''}
                      onChange={(e) => setEditingNote({ ...editingNote, category: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Date</label>
                    <input
                      type="text"
                      value={editingNote.date || ''}
                      onChange={(e) => setEditingNote({ ...editingNote, date: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Read Time</label>
                    <input
                      type="text"
                      value={editingNote.readTime || ''}
                      onChange={(e) => setEditingNote({ ...editingNote, readTime: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Tags (Comma-separated)</label>
                  <input
                    type="text"
                    value={Array.isArray(editingNote.tags) ? editingNote.tags.join(', ') : (editingNote.tags || '')}
                    onChange={(e) => setEditingNote({ ...editingNote, tags: e.target.value.split(',').map((t: string) => t.trim()).filter(Boolean) })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">Summary</label>
                  <textarea
                    rows={2}
                    value={editingNote.summary || ''}
                    onChange={(e) => setEditingNote({ ...editingNote, summary: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-mono text-gray-400 uppercase">
                      Content (Markdown)
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded text-cyan-400 hover:bg-cyan-500/20 text-xs font-mono cursor-pointer transition-all">
                      <ImageIcon className="w-3.5 h-3.5" />
                      {uploadingImage ? 'Uploading...' : 'Upload & Insert Image'}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImage}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const url = await handleUploadImageFile(file, 'notes');
                            if (url) {
                              setEditingNote((prev: any) => prev ? ({
                                ...prev,
                                content: (prev.content || '') + `\n\n![${file.name.replace(/\.[^/.]+$/, '')}](${url})\n\n`,
                              }) : null);
                            }
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <textarea
                    rows={10}
                    value={editingNote.content || ''}
                    onChange={(e) => setEditingNote({ ...editingNote, content: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg p-3.5 text-xs font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                {/* Edit Vault Lock Toggle + Passphrase */}
                <div className={`p-4 rounded-xl border space-y-3 transition-all ${editingNote.isLocked ? 'bg-amber-500/5 border-amber-500/40' : 'bg-[#050708] border-[#1b2631]'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Lock className={`w-4 h-4 ${editingNote.isLocked ? 'text-amber-400' : 'text-gray-500'}`} />
                      <div>
                        <span className="font-mono text-xs font-bold text-white block">LOCK AS VAULT NOTE?</span>
                        <span className="text-[11px] font-mono text-gray-400">
                          Vault notes require a passphrase to view full content.
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(editingNote.isLocked)}
                      onChange={(e) => {
                        const locked = e.target.checked;
                        setEditingNote((prev: any) => ({
                          ...prev,
                          isLocked: locked,
                          unlockPassword: locked && !prev.unlockPassword
                            ? `VAULT{${(prev.title || 'Note').replace(/[^a-zA-Z0-9]/g, '')}_${Math.random().toString(16).substring(2, 8).toUpperCase()}!}`
                            : locked ? prev.unlockPassword : '',
                        }));
                      }}
                      className="w-5 h-5 accent-amber-500 rounded cursor-pointer"
                    />
                  </div>

                  {editingNote.isLocked && (
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-mono text-amber-400 uppercase font-bold">
                            Vault Passphrase:
                          </label>
                          <button
                            type="button"
                            onClick={() => setEditingNote((prev: any) => ({
                              ...prev,
                              unlockPassword: `VAULT{${(prev.title || 'Note').replace(/[^a-zA-Z0-9]/g, '')}_${Math.random().toString(16).substring(2, 8).toUpperCase()}!}`,
                            }))}
                            className="text-[11px] font-mono text-amber-400 hover:underline flex items-center gap-1"
                          >
                            <Sparkles className="w-3 h-3" /> Regenerate
                          </button>
                        </div>
                        <input
                          type="text"
                          value={editingNote.unlockPassword || ''}
                          onChange={(e) => setEditingNote({ ...editingNote, unlockPassword: e.target.value })}
                          placeholder="Enter or auto-generate a vault passphrase"
                          className="w-full bg-[#050708] border border-amber-500/40 rounded-lg px-3 py-2 text-sm font-mono text-amber-400 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#1b2631] flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingNote(null)}
                    className="px-4 py-2 bg-[#0e141a] border border-[#1b2631] text-xs font-mono rounded-lg text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 bg-cyan-500 text-black font-mono font-bold text-xs rounded-lg hover:bg-cyan-400 transition-all flex items-center gap-2"
                  >
                    {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    SAVE CHANGES
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: EDIT SECURITY TOOL                                                 */}
        {/* ========================================================================= */}
        {editingTool && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#0a0f14] border border-[#1b2631] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#1b2631]">
                <h3 className="font-mono font-bold text-white text-base flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-yellow-400" /> EDIT SECURITY TOOL
                </h3>
                <button
                  onClick={() => setEditingTool(null)}
                  className="text-gray-500 hover:text-white text-xs font-mono font-bold"
                >
                  ✕ CLOSE
                </button>
              </div>

              <form onSubmit={handleUpdateTool} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Tool Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingTool.name || ''}
                      onChange={(e) => setEditingTool({ ...editingTool, name: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Language *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingTool.language || ''}
                      onChange={(e) => setEditingTool({ ...editingTool, language: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Category
                    </label>
                    <select
                      value={editingTool.category || 'Utility'}
                      onChange={(e) => setEditingTool({ ...editingTool, category: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    >
                      <option value="AD Exploitation">AD Exploitation</option>
                      <option value="Network Pivoting">Network Pivoting</option>
                      <option value="Credential Access">Credential Access</option>
                      <option value="Automation">Automation</option>
                      <option value="Recon">Recon</option>
                      <option value="Web Exploitation">Web Exploitation</option>
                      <option value="Post-Exploitation">Post-Exploitation</option>
                      <option value="Utility">Utility</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      GitHub URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://github.com/..."
                      value={editingTool.githubUrl || ''}
                      onChange={(e) => setEditingTool({ ...editingTool, githubUrl: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Associated Writeup Slug
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. htb-blackfield"
                      list="edit-writeup-slugs-list"
                      value={editingTool.relatedWriteupSlug || ''}
                      onChange={(e) => setEditingTool({ ...editingTool, relatedWriteupSlug: e.target.value })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                    <datalist id="edit-writeup-slugs-list">
                      {writeups.map((w) => (
                        <option key={w.slug} value={w.slug}>
                          {w.title}
                        </option>
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-3">
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Tags (Comma-separated)
                    </label>
                    <input
                      type="text"
                      value={Array.isArray(editingTool.tags) ? editingTool.tags.join(', ') : (editingTool.tags || '')}
                      onChange={(e) => setEditingTool({
                        ...editingTool,
                        tags: e.target.value.split(',').map((t: string) => t.trim()).filter(Boolean),
                      })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      value={editingTool.displayOrder ?? 0}
                      onChange={(e) => setEditingTool({ ...editingTool, displayOrder: parseInt(e.target.value) || 0 })}
                      className="w-full bg-[#050708] border border-[#1b2631] rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-400 uppercase mb-1">
                    Description *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={editingTool.description || ''}
                    onChange={(e) => setEditingTool({ ...editingTool, description: e.target.value })}
                    className="w-full bg-[#050708] border border-[#1b2631] rounded-lg p-3 text-sm font-mono text-white focus:border-yellow-400 focus:outline-none"
                  />
                </div>

                <div className="pt-3 border-t border-[#1b2631] flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingTool(null)}
                    className="px-4 py-2 bg-[#0e141a] border border-[#1b2631] text-xs font-mono rounded-lg text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 bg-yellow-400 text-black font-mono font-bold text-xs rounded-lg hover:bg-yellow-300 transition-all flex items-center gap-2"
                  >
                    {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    SAVE CHANGES
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
