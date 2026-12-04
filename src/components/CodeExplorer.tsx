import {useMemo, useState} from 'react';
import {Check, Copy, Download, FileCode2, Search} from 'lucide-react';
import {
  ALL_FLUTTER_FILES,
  FLUTTER_LAYERS,
  type CombinedFlutterCodeFile,
  type FlutterLayer,
} from '../data/flutterFiles';

interface CodeExplorerProps {
  onDownloadProject: () => void;
}

export function CodeExplorer({onDownloadProject}: CodeExplorerProps) {
  const [selectedId, setSelectedId] = useState<string>('google_login_screen');
  const [activeLayer, setActiveLayer] = useState<FlutterLayer | 'الكل'>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredFiles = useMemo(() => {
    return ALL_FLUTTER_FILES.filter((file) => {
      const layerMatch = activeLayer === 'الكل' || file.layer === activeLayer;
      const q = searchQuery.trim().toLowerCase();
      const textMatch =
        !q ||
        file.path.toLowerCase().includes(q) ||
        file.titleAr.includes(searchQuery.trim()) ||
        file.summaryAr.includes(searchQuery.trim());
      return layerMatch && textMatch;
    });
  }, [activeLayer, searchQuery]);

  const activeFile = useMemo(() => {
    return (
      ALL_FLUTTER_FILES.find((f) => f.id === selectedId) ??
      filteredFiles[0] ??
      ALL_FLUTTER_FILES[0]
    );
  }, [selectedId, filteredFiles]);

  const handleCopy = async (file: CombinedFlutterCodeFile) => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedId(file.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = file.content;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(file.id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const lineCount = activeFile.content.split('\n').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#F8F9FA]">
            الشفرة المصدرية الكاملة للتطبيق (التاجر + الزبون + قواعد الأمان)
          </h2>
          <p className="mt-2 text-sm text-[#A0A5B8] max-w-2xl leading-relaxed">
            {ALL_FLUTTER_FILES.length} ملفاً إنتاجياً كاملاً بنسبة 100% دون أي اختصارات أو TODO: النماذج وخدمات Firebase، شاشات التاجر والماسح الثنائي، شاشات الزبون 5+1، وقواعد firestore.rules.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadProject}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold hover:bg-[#c5a02d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>تحميل ملفات المشروع (.zip)</span>
        </button>
      </div>

      {/* Layer filter bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveLayer('الكل')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            activeLayer === 'الكل'
              ? 'bg-[#D4AF37] text-[#12141D]'
              : 'bg-[#191C28] text-[#F8F9FA]/80 border border-white/10 hover:border-[#D4AF37]/40'
          }`}
        >
          جميع الملفات ({ALL_FLUTTER_FILES.length})
        </button>
        {FLUTTER_LAYERS.map((layer) => (
          <button
            key={layer}
            type="button"
            onClick={() => setActiveLayer(layer)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeLayer === layer
                ? 'bg-[#D4AF37] text-[#12141D]'
                : 'bg-[#191C28] text-[#F8F9FA]/80 border border-white/10 hover:border-[#D4AF37]/40'
            }`}
          >
            {layer}
          </button>
        ))}
      </div>

      {/* IDE Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl bg-[#191C28] border border-white/10 overflow-hidden">
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-l border-white/10 flex flex-col max-h-[620px]">
          <div className="p-3.5 border-b border-white/10">
            <div className="relative">
              <Search className="w-4 h-4 text-[#D4AF37] absolute right-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في ملفات المشروع..."
                className="w-full rounded-xl bg-[#12141D] border border-white/10 pr-9 pl-3 py-2 text-xs text-[#F8F9FA] placeholder:text-[#A0A5B8] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto luxury-scroll divide-y divide-white/5">
            {filteredFiles.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#A0A5B8]">
                لا توجد ملفات مطابقة للبحث.
              </div>
            ) : (
              filteredFiles.map((file) => {
                const isSelected = activeFile.id === file.id;
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setSelectedId(file.id)}
                    className={`w-full text-right px-4 py-3 transition-colors cursor-pointer flex items-start gap-3 ${
                      isSelected ? 'bg-[#202434]' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <FileCode2
                      className={`w-4 h-4 mt-1 shrink-0 ${
                        isSelected ? 'text-[#D4AF37]' : 'text-[#A0A5B8]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-bold truncate ${
                          isSelected ? 'text-[#D4AF37]' : 'text-[#F8F9FA]'
                        }`}
                      >
                        {file.titleAr}
                      </p>
                      <p
                        dir="ltr"
                        className="font-mono text-[11px] text-[#A0A5B8] truncate text-right mt-0.5"
                      >
                        {file.path}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <div className="lg:col-span-8 flex flex-col max-h-[620px] bg-[#12141D]">
          <div className="px-5 py-3.5 bg-[#191C28] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#A0A5B8]">
                <span className="text-[#D4AF37] font-semibold">{activeFile.layer}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{lineCount} سطراً</span>
                <span aria-hidden="true">·</span>
                <span dir="ltr" className="font-mono text-[#F8F9FA]/80">
                  {activeFile.path}
                </span>
              </div>
              <p className="text-xs text-[#A0A5B8] mt-1">{activeFile.summaryAr}</p>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(activeFile)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#202434] border border-white/10 hover:border-[#D4AF37]/50 text-xs font-semibold text-[#F8F9FA] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {copiedId === activeFile.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span className="text-[#D4AF37]">تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>نسخ الملف</span>
                </>
              )}
            </button>
          </div>

          <div className="flex-1 overflow-auto luxury-scroll p-5" dir="ltr">
            <pre className="font-mono text-[12.5px] leading-6 text-[#F8F9FA]/90">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
