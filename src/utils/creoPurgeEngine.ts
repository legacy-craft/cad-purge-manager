import type { CreoFileEntry } from '../types/purge';

const CREO_MODEL_EXTENSIONS = new Set([
  'prt',
  'asm',
  'drw',
  'frm',
  'sec',
  'lay',
  'mfg',
  'rep',
  'sym',
  'gph',
  'dgm',
  'mrk',
  'cem',
  'pk',
]);

const CREO_AUX_PATTERNS = [
  /^trail\.txt\.\d+$/i,
  /\.crc\.\d+$/i,
  /\.log\.\d+$/i,
  /\.ger$/i,
  /\.m_p$/i,
  /^std\.out$/i,
  /^current_session\.pro$/i,
  /^errors\.log\.\d+$/i,
];

export interface ParsedCreoName {
  baseName: string;
  ext: string;
  version: number | null;
  isCreoVersioned: boolean;
  isAuxiliary: boolean;
}

export function parseCreoFileName(fileName: string): ParsedCreoName {
  const auxMatch = CREO_AUX_PATTERNS.some((rx) => rx.test(fileName));

  // Match pattern like "engine_block.prt.14" or "trail.txt.3"
  const versionMatch = fileName.match(/^(.+)\.([a-z0-9_]+)\.(\d+)$/i);
  if (versionMatch) {
    const stem = versionMatch[1];
    const ext = versionMatch[2].toLowerCase();
    const version = parseInt(versionMatch[3], 10);

    if (CREO_MODEL_EXTENSIONS.has(ext) && Number.isFinite(version) && version > 0) {
      return {
        baseName: `${stem}.${ext}`,
        ext,
        version,
        isCreoVersioned: true,
        isAuxiliary: false,
      };
    }

    if (auxMatch) {
      return {
        baseName: `${stem}.${ext}`,
        ext,
        version,
        isCreoVersioned: false,
        isAuxiliary: true,
      };
    }
  }

  return {
    baseName: fileName,
    ext: fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() || '' : '',
    version: null,
    isCreoVersioned: false,
    isAuxiliary: auxMatch,
  };
}

export interface RawScannedFile {
  id: string;
  name: string;
  relativePath: string;
  folderPath: string;
  sizeBytes: number;
  modifiedAt: string;
}

export function evaluatePurgeCandidates(
  rawFiles: RawScannedFile[],
  options: {
    recursive: boolean;
    keepLastVersions: number;
    includeAuxiliary: boolean;
  }
): CreoFileEntry[] {
  const { recursive, keepLastVersions, includeAuxiliary } = options;

  // Filter out _PurgeBin internal folder and optionally non-root folders
  const eligible = rawFiles.filter((f) => {
    if (f.relativePath.includes('_PurgeBin')) return false;
    if (!recursive && f.folderPath !== '.') return false;
    return true;
  });

  // Group versioned Creo files by (folderPath + '/' + baseName)
  const groups = new Map<string, Array<{ raw: RawScannedFile; parsed: ParsedCreoName }>>();
  const entries: CreoFileEntry[] = [];

  for (const raw of eligible) {
    const parsed = parseCreoFileName(raw.name);
    if (parsed.isCreoVersioned && parsed.version !== null) {
      const key = `${raw.folderPath}::${parsed.baseName.toLowerCase()}`;
      const list = groups.get(key) || [];
      list.push({ raw, parsed });
      groups.set(key, list);
    } else if (parsed.isAuxiliary) {
      entries.push({
        id: raw.id,
        name: raw.name,
        baseName: parsed.baseName,
        ext: parsed.ext,
        version: parsed.version,
        relativePath: raw.relativePath,
        folderPath: raw.folderPath,
        sizeBytes: raw.sizeBytes,
        modifiedAt: raw.modifiedAt,
        isCreoVersioned: false,
        isAuxiliary: true,
        status: includeAuxiliary ? 'obsolete' : 'keep',
      });
    } else {
      entries.push({
        id: raw.id,
        name: raw.name,
        baseName: parsed.baseName,
        ext: parsed.ext,
        version: null,
        relativePath: raw.relativePath,
        folderPath: raw.folderPath,
        sizeBytes: raw.sizeBytes,
        modifiedAt: raw.modifiedAt,
        isCreoVersioned: false,
        isAuxiliary: false,
        status: 'keep',
      });
    }
  }

  for (const groupItems of groups.values()) {
    groupItems.sort((a, b) => (b.parsed.version ?? 0) - (a.parsed.version ?? 0));
    const highestVersion = groupItems[0]?.parsed.version ?? 1;

    groupItems.forEach((item, index) => {
      const isKeep = index < keepLastVersions;
      entries.push({
        id: item.raw.id,
        name: item.raw.name,
        baseName: item.parsed.baseName,
        ext: item.parsed.ext,
        version: item.parsed.version,
        relativePath: item.raw.relativePath,
        folderPath: item.raw.folderPath,
        sizeBytes: item.raw.sizeBytes,
        modifiedAt: item.raw.modifiedAt,
        isCreoVersioned: true,
        isAuxiliary: false,
        status: isKeep ? 'keep' : 'obsolete',
        keptVersion: highestVersion,
      });
    });
  }

  // Sort nicely by folderPath, baseName, version desc
  return entries.sort((a, b) => {
    const folderCmp = a.folderPath.localeCompare(b.folderPath);
    if (folderCmp !== 0) return folderCmp;
    const baseCmp = a.baseName.localeCompare(b.baseName);
    if (baseCmp !== 0) return baseCmp;
    return (b.version ?? 0) - (a.version ?? 0);
  });
}

export function createSampleCreoRawFiles(): RawScannedFile[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();
  const files: RawScannedFile[] = [];

  const pushVersions = (
    folderPath: string,
    baseName: string,
    maxVer: number,
    baseSizeKb: number,
    startHoursAgo: number
  ) => {
    for (let v = 1; v <= maxVer; v++) {
      const name = `${baseName}.${v}`;
      const relativePath = folderPath === '.' ? name : `${folderPath}/${name}`;
      const sizeBytes = Math.round((baseSizeKb + v * 185) * 1024);
      files.push({
        id: `sample_${relativePath}`,
        name,
        relativePath,
        folderPath,
        sizeBytes,
        modifiedAt: hoursAgo(startHoursAgo + (maxVer - v) * 14),
      });
    }
  };

  // Root folder assemblies & trails
  pushVersions('.', 'v8_powertrain_master.asm', 6, 4820, 2);
  pushVersions('.', 'v8_powertrain_master.drw', 4, 2150, 5);
  pushVersions('.', 'mounting_frame_main.prt', 5, 1940, 8);
  files.push(
    {
      id: 'sample_trail.txt.1',
      name: 'trail.txt.1',
      relativePath: 'trail.txt.1',
      folderPath: '.',
      sizeBytes: 42_100,
      modifiedAt: hoursAgo(96),
    },
    {
      id: 'sample_trail.txt.2',
      name: 'trail.txt.2',
      relativePath: 'trail.txt.2',
      folderPath: '.',
      sizeBytes: 68_420,
      modifiedAt: hoursAgo(48),
    },
    {
      id: 'sample_trail.txt.3',
      name: 'trail.txt.3',
      relativePath: 'trail.txt.3',
      folderPath: '.',
      sizeBytes: 51_800,
      modifiedAt: hoursAgo(12),
    }
  );

  // Subfolder 1: Crankcase Machining
  pushVersions('01_Crankcase_Machining', 'crankcase_upper_casting.prt', 12, 8450, 3);
  pushVersions('01_Crankcase_Machining', 'crankcase_lower_bedplate.prt', 8, 6120, 6);
  pushVersions('01_Crankcase_Machining', 'main_bearing_cap_set.asm', 5, 1890, 10);
  files.push({
    id: 'sample_01_crc',
    name: 'crankcase_upper_casting.crc.1',
    relativePath: '01_Crankcase_Machining/crankcase_upper_casting.crc.1',
    folderPath: '01_Crankcase_Machining',
    sizeBytes: 18_240,
    modifiedAt: hoursAgo(40),
  });

  // Subfolder 2: Valve Train
  pushVersions('02_Valve_Train', 'camshaft_intake_lh.prt', 9, 3210, 4);
  pushVersions('02_Valve_Train', 'camshaft_exhaust_rh.prt', 7, 3180, 7);
  pushVersions('02_Valve_Train', 'valve_spring_retainer.prt', 4, 940, 22);
  pushVersions('02_Valve_Train', 'timing_gear_housing.asm', 6, 4120, 11);

  // Subfolder 3: Cooling Manifold
  pushVersions('03_Cooling_Manifold', 'coolant_jacket_adapter.prt', 10, 2750, 5);
  pushVersions('03_Cooling_Manifold', 'thermostat_housing_cnc.prt', 5, 1640, 18);
  pushVersions('03_Cooling_Manifold/CFD_Exports', 'manifold_core_cavity.prt', 4, 5210, 15);
  files.push({
    id: 'sample_03_log',
    name: 'cad_regen.log.1',
    relativePath: '03_Cooling_Manifold/cad_regen.log.1',
    folderPath: '03_Cooling_Manifold',
    sizeBytes: 94_500,
    modifiedAt: hoursAgo(60),
  });

  // Subfolder 4: ISO Drawings
  pushVersions('04_Drawings_ISO', 'crankcase_machining_iso.drw', 7, 3890, 6);
  pushVersions('04_Drawings_ISO', 'camshaft_tolerance_sheet.drw', 4, 1520, 16);
  pushVersions('04_Drawings_ISO', 'a1_metric_template.frm', 2, 410, 120);

  return files;
}

export async function scanLocalFileList(fileList: FileList): Promise<{
  rootName: string;
  files: RawScannedFile[];
}> {
  const arr = Array.from(fileList);
  if (arr.length === 0) {
    return { rootName: '', files: [] };
  }

  const firstRel = (arr[0] as File & { webkitRelativePath?: string }).webkitRelativePath || arr[0].name;
  const rootName = firstRel.includes('/') ? firstRel.split('/')[0] : 'SelectedFolder';

  const files: RawScannedFile[] = arr.map((file, idx) => {
    const fullRel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    const stripped = fullRel.startsWith(`${rootName}/`) ? fullRel.slice(rootName.length + 1) : fullRel;
    const lastSlash = stripped.lastIndexOf('/');
    const folderPath = lastSlash === -1 ? '.' : stripped.slice(0, lastSlash);
    return {
      id: `local_${idx}_${stripped}`,
      name: file.name,
      relativePath: stripped,
      folderPath,
      sizeBytes: file.size,
      modifiedAt: new Date(file.lastModified).toISOString(),
    };
  });

  return { rootName, files };
}

export async function scanDirectoryHandleRecursive(
  dirHandle: FileSystemDirectoryHandle,
  prefix = ''
): Promise<RawScannedFile[]> {
  const results: RawScannedFile[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for await (const [name, handle] of (dirHandle as any).entries()) {
    if (name === '_PurgeBin') continue;
    const relPath = prefix ? `${prefix}/${name}` : name;
    if (handle.kind === 'file') {
      const file = await (handle as FileSystemFileHandle).getFile();
      results.push({
        id: `fs_${relPath}`,
        name,
        relativePath: relPath,
        folderPath: prefix || '.',
        sizeBytes: file.size,
        modifiedAt: new Date(file.lastModified).toISOString(),
      });
    } else if (handle.kind === 'directory') {
      const sub = await scanDirectoryHandleRecursive(handle as FileSystemDirectoryHandle, relPath);
      results.push(...sub);
    }
  }
  return results;
}
