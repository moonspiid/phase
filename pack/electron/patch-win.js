const fs = require('fs');
const { NtExecutable, NtExecutableResource, Resource, Data } = require('resedit');

const exePath = process.argv[2];
const icoPath = process.argv[3];

const exe = NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
const res = NtExecutableResource.from(exe);

const iconFile = Data.IconFile.from(fs.readFileSync(icoPath));
Resource.IconGroupEntry.replaceIconsForResource(
  res.entries, 1, 1033, iconFile.icons.map((i) => i.data)
);

const [vi] = Resource.VersionInfo.fromEntries(res.entries);
if (vi) {
  vi.setStringValues({ lang: 1033, codepage: 1200 }, {
    FileDescription: 'PHASE',
    ProductName: 'PHASE',
    InternalName: 'PHASE',
    OriginalFilename: 'PHASE.exe',
    CompanyName: 'moonspiid',
    LegalCopyright: 'Copyright (c) 2026 moonspiid',
    FileVersion: '1.0.0',
    ProductVersion: '1.0.0'
  });
  vi.setFileVersion(1, 0, 0, 0);
  vi.setProductVersion(1, 0, 0, 0);
  vi.outputToResourceEntries(res.entries);
}

res.outputResource(exe);
fs.writeFileSync(exePath, Buffer.from(exe.generate()));
console.log('patched', exePath);
