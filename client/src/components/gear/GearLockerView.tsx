import React, { useState } from 'react';
import type { Camera, Lens, FilmStock, FilmFormat } from '@catenicus/shared';
import { STANDARD_SHUTTER_SPEEDS } from '@catenicus/shared';
import { api, SystemInfo } from '../../api/client';
import { Camera as CameraIcon, Aperture, Film, Database, Pencil, Check, X } from 'lucide-react';

interface GearLockerViewProps {
  cameras: Camera[];
  lenses: Lens[];
  filmStocks: FilmStock[];
  systemInfo: SystemInfo | null;
  onRefresh: () => void;
}

const FAST_SHUTTER_OPTIONS = ['1/4000', '1/2000', '1/1000', '1/500', '1/250', '1/125'];
const SLOW_SHUTTER_OPTIONS = ['1/30', '1/15', '1/8', '1/4', '1/2', '1', '2', '4', '8'];

function buildShutterSlice(fastest: string, slowest: string): string[] {
  const startIdx = STANDARD_SHUTTER_SPEEDS.indexOf(fastest);
  const endIdx = STANDARD_SHUTTER_SPEEDS.indexOf(slowest);
  if (startIdx === -1 || endIdx === -1 || startIdx > endIdx) {
    return STANDARD_SHUTTER_SPEEDS;
  }
  return STANDARD_SHUTTER_SPEEDS.slice(startIdx, endIdx + 1);
}

export const GearLockerView: React.FC<GearLockerViewProps> = ({
  cameras,
  lenses,
  filmStocks,
  systemInfo,
  onRefresh
}) => {
  // Add Camera form state
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [format, setFormat] = useState<FilmFormat>('35mm');
  const [hasFixedLens, setHasFixedLens] = useState(false);
  const [fixedLensSpec, setFixedLensSpec] = useState('');

  // Edit Camera inline state
  const [editingCamId, setEditingCamId] = useState<string | null>(null);
  const [editCamMake, setEditCamMake] = useState('');
  const [editCamModel, setEditCamModel] = useState('');
  const [editCamFormat, setEditCamFormat] = useState<FilmFormat>('35mm');
  const [editCamFastest, setEditCamFastest] = useState('1/1000');
  const [editCamSlowest, setEditCamSlowest] = useState('1');
  const [editCamHasFixed, setEditCamHasFixed] = useState(false);
  const [editCamFixedSpec, setEditCamFixedSpec] = useState('');
  const [editCamNotes, setEditCamNotes] = useState('');

  // Add Lens form state
  const [lensName, setLensName] = useState('');
  const [focalLength, setFocalLength] = useState('50');
  const [maxAperture, setMaxAperture] = useState('1.8');
  const [minAperture, setMinAperture] = useState('16');
  const [lensIsFixed, setLensIsFixed] = useState(false);
  const [lensMount, setLensMount] = useState('');
  const [lensCameraId, setLensCameraId] = useState<string>(cameras[0]?.id || '');

  // Edit Lens inline state
  const [editingLensId, setEditingLensId] = useState<string | null>(null);
  const [editLensName, setEditLensName] = useState('');
  const [editLensFocal, setEditLensFocal] = useState('50');
  const [editLensMaxAp, setEditLensMaxAp] = useState('1.8');
  const [editLensMinAp, setEditLensMinAp] = useState('16');
  const [editLensIsFixed, setEditLensIsFixed] = useState(false);
  const [editLensMount, setEditLensMount] = useState('');
  const [editLensCameraId, setEditLensCameraId] = useState<string>('');

  const handleAddCamera = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!make.trim() || !model.trim()) return;
    await api.createCamera({
      name: `${make.trim()} ${model.trim()}`,
      make: make.trim(),
      model: model.trim(),
      format,
      fixedLensSpec: hasFixedLens ? (fixedLensSpec.trim() || 'Fixed Lens') : null
    });
    setMake('');
    setModel('');
    setHasFixedLens(false);
    setFixedLensSpec('');
    onRefresh();
  };

  const startEditCamera = (cam: Camera) => {
    setEditingCamId(cam.id);
    setEditCamMake(cam.make);
    setEditCamModel(cam.model);
    setEditCamFormat(cam.format);
    setEditCamFastest(cam.shutterSpeeds[0] || '1/1000');
    setEditCamSlowest(cam.shutterSpeeds[cam.shutterSpeeds.length - 1] || '1');
    setEditCamHasFixed(Boolean(cam.fixedLensSpec));
    setEditCamFixedSpec(cam.fixedLensSpec || '');
    setEditCamNotes(cam.notes || '');
  };

  const handleSaveCamera = async (e: React.FormEvent, camId: string) => {
    e.preventDefault();
    if (!editCamMake.trim() || !editCamModel.trim()) return;
    await api.updateCamera(camId, {
      name: `${editCamMake.trim()} ${editCamModel.trim()}`,
      make: editCamMake.trim(),
      model: editCamModel.trim(),
      format: editCamFormat,
      shutterSpeeds: buildShutterSlice(editCamFastest, editCamSlowest),
      fixedLensSpec: editCamHasFixed ? (editCamFixedSpec.trim() || 'Fixed Lens') : null,
      notes: editCamNotes.trim() || null
    });
    setEditingCamId(null);
    onRefresh();
  };

  const handleAddLens = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lensName.trim()) return;
    const maxAp = Number(maxAperture) || 2.8;
    const minAp = Number(minAperture) || maxAp;
    await api.createLens({
      name: lensName.trim(),
      focalLengthMm: Number(focalLength) || 50,
      maxAperture: Math.min(maxAp, minAp),
      minAperture: Math.max(maxAp, minAp),
      mount: lensIsFixed ? 'Fixed' : (lensMount.trim() || null),
      cameraId: lensCameraId || null
    });
    setLensName('');
    setLensMount('');
    setLensIsFixed(false);
    onRefresh();
  };

  const startEditLens = (lens: Lens) => {
    setEditingLensId(lens.id);
    setEditLensName(lens.name);
    setEditLensFocal(String(lens.focalLengthMm));
    setEditLensMaxAp(String(lens.maxAperture));
    setEditLensMinAp(String(lens.minAperture));
    setEditLensIsFixed(lens.mount === 'Fixed');
    setEditLensMount(lens.mount === 'Fixed' ? '' : (lens.mount || ''));
    setEditLensCameraId(lens.cameraId || '');
  };

  const handleSaveLens = async (e: React.FormEvent, lensId: string) => {
    e.preventDefault();
    if (!editLensName.trim()) return;
    const maxAp = Number(editLensMaxAp) || 2.8;
    const minAp = Number(editLensMinAp) || maxAp;
    await api.updateLens(lensId, {
      name: editLensName.trim(),
      focalLengthMm: Number(editLensFocal) || 50,
      maxAperture: Math.min(maxAp, minAp),
      minAperture: Math.max(maxAp, minAp),
      mount: editLensIsFixed ? 'Fixed' : (editLensMount.trim() || null),
      cameraId: editLensCameraId || null
    });
    setEditingLensId(null);
    onRefresh();
  };

  return (
    <div className="flex flex-col gap-5 pb-8">
      {/* Camera Bodies Section */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
          <CameraIcon className="w-4 h-4" />
          <span>Camera Bodies ({cameras.length})</span>
        </div>

        <div className="grid gap-2.5">
          {cameras.map((cam) => {
            const isEditing = editingCamId === cam.id;
            if (isEditing) {
              return (
                <form
                  key={cam.id}
                  onSubmit={(e) => handleSaveCamera(e, cam.id)}
                  className="bg-zinc-950 border border-emerald-500/60 rounded-xl p-3 flex flex-col gap-2.5"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-0.5">Make</label>
                      <input
                        type="text"
                        value={editCamMake}
                        onChange={(e) => setEditCamMake(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-0.5">Model</label>
                      <input
                        type="text"
                        value={editCamModel}
                        onChange={(e) => setEditCamModel(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-0.5">Format</label>
                      <select
                        value={editCamFormat}
                        onChange={(e) => setEditCamFormat(e.target.value as FilmFormat)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100"
                      >
                        <option value="35mm">35mm</option>
                        <option value="120_645">6x4.5</option>
                        <option value="120_6x6">6x6</option>
                        <option value="120_6x7">6x7</option>
                        <option value="4x5">4x5</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-0.5">Max Shutter</label>
                      <select
                        value={editCamFastest}
                        onChange={(e) => setEditCamFastest(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100 font-mono"
                      >
                        {FAST_SHUTTER_OPTIONS.map((s) => (
                          <option key={s} value={s}>{s}s</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-0.5">Slowest</label>
                      <select
                        value={editCamSlowest}
                        onChange={(e) => setEditCamSlowest(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100 font-mono"
                      >
                        {SLOW_SHUTTER_OPTIONS.map((s) => (
                          <option key={s} value={s}>{s}s</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={editCamHasFixed}
                        onChange={(e) => setEditCamHasFixed(e.target.checked)}
                        className="accent-emerald-400"
                      />
                      <span>Fixed lens body</span>
                    </label>
                    {editCamHasFixed && (
                      <input
                        type="text"
                        value={editCamFixedSpec}
                        onChange={(e) => setEditCamFixedSpec(e.target.value)}
                        placeholder="e.g. 35mm f/2.8 Zuiko"
                        className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-zinc-100"
                      />
                    )}
                  </div>

                  <input
                    type="text"
                    value={editCamNotes}
                    onChange={(e) => setEditCamNotes(e.target.value)}
                    placeholder="Body notes (optional)"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
                  />

                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingCamId(null)}
                      className="px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 text-xs flex items-center gap-1"
                    >
                      <X className="w-3 h-3" /> Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-lg bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" /> Save
                    </button>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={cam.id}
                className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-zinc-100">{cam.name}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                      {cam.format}
                    </span>
                    {cam.fixedLensSpec && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                        Fixed: {cam.fixedLensSpec}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                    Shutters: {cam.shutterSpeeds[0]}s … {cam.shutterSpeeds[cam.shutterSpeeds.length - 1]}s
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {cam.activeRoll ? (
                    <div className="text-right bg-emerald-500/15 border border-emerald-500/40 rounded-lg px-2 py-1">
                      <div className="text-[9px] font-mono text-emerald-300">
                        LOADED • {cam.activeRoll.frameCount}/{cam.activeRoll.maxFrames}
                      </div>
                      <div className="text-[11px] font-semibold text-zinc-100">
                        {cam.activeRoll.filmName} @ {cam.activeRoll.ratedIso}
                      </div>
                    </div>
                  ) : (
                    <span className="text-[11px] font-mono text-zinc-500 px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-800">
                      Empty
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => startEditCamera(cam)}
                    className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/40 transition"
                    title="Edit camera body"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Camera Form */}
        <form onSubmit={handleAddCamera} className="pt-2 border-t border-zinc-800 flex flex-col gap-2">
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={make}
              onChange={(e) => setMake(e.target.value)}
              placeholder="Make (e.g. Nikon)"
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100"
            />
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Model (e.g. FM2)"
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100"
            />
            <div className="flex gap-1.5">
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as FilmFormat)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-zinc-100 flex-1"
              >
                <option value="35mm">35mm</option>
                <option value="120_645">6x4.5</option>
                <option value="120_6x6">6x6</option>
                <option value="120_6x7">6x7</option>
                <option value="4x5">4x5</option>
              </select>
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-emerald-400 text-zinc-950 font-bold text-xs shrink-0"
              >
                Add
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-[11px] text-zinc-400 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={hasFixedLens}
                onChange={(e) => setHasFixedLens(e.target.checked)}
                className="accent-emerald-400"
              />
              <span>Fixed lens camera</span>
            </label>
            {hasFixedLens && (
              <input
                type="text"
                value={fixedLensSpec}
                onChange={(e) => setFixedLensSpec(e.target.value)}
                placeholder="Fixed lens spec (e.g. 35mm f/2.8)"
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-zinc-100"
              />
            )}
          </div>
        </form>
      </div>

      {/* Lenses Section (Interchangeable & Fixed Lenses) */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
          <Aperture className="w-4 h-4" />
          <span>Lenses ({lenses.length})</span>
        </div>

        <div className="grid gap-2">
          {lenses.map((lens) => {
            const cam = cameras.find((c) => c.id === lens.cameraId);
            const isEditing = editingLensId === lens.id;

            if (isEditing) {
              return (
                <form
                  key={lens.id}
                  onSubmit={(e) => handleSaveLens(e, lens.id)}
                  className="bg-zinc-950 border border-emerald-500/60 rounded-xl p-3 flex flex-col gap-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-0.5">Lens Name</label>
                      <input
                        type="text"
                        value={editLensName}
                        onChange={(e) => setEditLensName(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-0.5">Camera Body</label>
                      <select
                        value={editLensCameraId}
                        onChange={(e) => setEditLensCameraId(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100"
                      >
                        <option value="">Any / Unassigned</option>
                        {cameras.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-0.5">Focal (mm)</label>
                      <input
                        type="number"
                        step="1"
                        min="8"
                        max="1200"
                        value={editLensFocal}
                        onChange={(e) => setEditLensFocal(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-0.5">Widest f/</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.95"
                        max="32"
                        value={editLensMaxAp}
                        onChange={(e) => setEditLensMaxAp(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-zinc-400 block mb-0.5">Narrowest f/</label>
                      <input
                        type="number"
                        step="0.1"
                        min="1"
                        max="64"
                        value={editLensMinAp}
                        onChange={(e) => setEditLensMinAp(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={editLensIsFixed}
                        onChange={(e) => setEditLensIsFixed(e.target.checked)}
                        className="accent-emerald-400"
                      />
                      <span>Fixed lens</span>
                    </label>
                    {!editLensIsFixed && (
                      <input
                        type="text"
                        value={editLensMount}
                        onChange={(e) => setEditLensMount(e.target.value)}
                        placeholder="Mount (e.g. Minolta SR, Nikon F)"
                        className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-zinc-100"
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingLensId(null)}
                      className="px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 text-xs flex items-center gap-1"
                    >
                      <X className="w-3 h-3" /> Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-lg bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" /> Save
                    </button>
                  </div>
                </form>
              );
            }

            return (
              <div
                key={lens.id}
                className="bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-zinc-100">{lens.name}</span>
                    {lens.mount === 'Fixed' && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Fixed
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {cam ? cam.name : 'Unassigned'}
                    {lens.mount && lens.mount !== 'Fixed' ? ` • ${lens.mount}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-emerald-400">
                    {lens.focalLengthMm}mm •{' '}
                    {lens.maxAperture === lens.minAperture
                      ? `f/${lens.maxAperture}`
                      : `f/${lens.maxAperture}–f/${lens.minAperture}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditLens(lens)}
                    className="p-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/40 transition"
                    title="Edit lens"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Lens Form with Focal Length, Widest/Narrowest Aperture, & Fixed Toggle */}
        <form onSubmit={handleAddLens} className="pt-2 border-t border-zinc-800 flex flex-col gap-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={lensName}
              onChange={(e) => setLensName(e.target.value)}
              placeholder="Lens name (e.g. Zuiko 35mm f/2.8)"
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100"
            />
            <select
              value={lensCameraId}
              onChange={(e) => setLensCameraId(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100"
            >
              <option value="">Any / Unassigned Body</option>
              {cameras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] font-mono text-zinc-500 block mb-0.5">Focal (mm)</label>
              <input
                type="number"
                step="1"
                min="8"
                max="1200"
                value={focalLength}
                onChange={(e) => setFocalLength(e.target.value)}
                placeholder="50"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-zinc-500 block mb-0.5">Widest f/</label>
              <input
                type="number"
                step="0.1"
                min="0.95"
                max="32"
                value={maxAperture}
                onChange={(e) => setMaxAperture(e.target.value)}
                placeholder="1.8"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-zinc-500 block mb-0.5">Narrowest f/</label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="64"
                value={minAperture}
                onChange={(e) => setMinAperture(e.target.value)}
                placeholder="16"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 font-mono"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-[11px] text-zinc-400 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={lensIsFixed}
                onChange={(e) => setLensIsFixed(e.target.checked)}
                className="accent-emerald-400"
              />
              <span>Fixed lens</span>
            </label>
            {!lensIsFixed && (
              <input
                type="text"
                value={lensMount}
                onChange={(e) => setLensMount(e.target.value)}
                placeholder="Mount (optional)"
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100"
              />
            )}
            <button
              type="submit"
              className="ml-auto px-3 py-1.5 rounded-xl bg-emerald-400 text-zinc-950 font-bold text-xs shrink-0"
            >
              + Add Lens
            </button>
          </div>
        </form>
      </div>

      {/* Film Stock Library */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col gap-2.5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400">
          <Film className="w-4 h-4" />
          <span>Film Stock Library ({filmStocks.length})</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filmStocks.map((st) => (
            <span
              key={st.id}
              className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 font-mono"
            >
              {st.brand} {st.name} • ISO {st.boxIso} ({st.process})
            </span>
          ))}
        </div>
      </div>

      {/* Databases Section (moved to bottom & renamed) */}
      {systemInfo && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                <Database className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  Databases
                </div>
                <div className="text-[11px] font-mono text-zinc-400 truncate">
                  catenicus.sqlite • NAS: {systemInfo.rollsDir}
                </div>
              </div>
            </div>
            <div className="text-right font-mono text-xs shrink-0">
              <div className="text-emerald-400 font-bold">{systemInfo.rollCount} Rolls</div>
              <div className="text-zinc-400 text-[11px]">{systemInfo.frameCount} Frames</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-zinc-800/80 text-[11px] font-mono">
            <div className="bg-zinc-950 rounded-xl p-2 border border-zinc-800">
              <span className="text-emerald-400 font-bold block">cameras ({cameras.length})</span>
              <span className="text-zinc-500 text-[10px]">PK: id, format, speeds</span>
            </div>
            <div className="bg-zinc-950 rounded-xl p-2 border border-zinc-800">
              <span className="text-emerald-400 font-bold block">lenses ({lenses.length})</span>
              <span className="text-zinc-500 text-[10px]">FK → cameras.id</span>
            </div>
            <div className="bg-zinc-950 rounded-xl p-2 border border-zinc-800">
              <span className="text-emerald-400 font-bold block">film_stocks ({filmStocks.length})</span>
              <span className="text-zinc-500 text-[10px]">PK: id, box_iso, process</span>
            </div>
            <div className="bg-zinc-950 rounded-xl p-2 border border-zinc-800">
              <span className="text-emerald-400 font-bold block">rolls ({systemInfo.rollCount})</span>
              <span className="text-zinc-500 text-[10px]">FK → cameras.id, film_stocks.id</span>
            </div>
            <div className="bg-zinc-950 rounded-xl p-2 border border-zinc-800">
              <span className="text-emerald-400 font-bold block">frames ({systemInfo.frameCount})</span>
              <span className="text-zinc-500 text-[10px]">FK → rolls.id, lenses.id</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
