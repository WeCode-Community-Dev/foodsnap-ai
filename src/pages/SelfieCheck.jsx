import { useEffect, useRef, useState } from 'react';
import { Camera, Loader, Smile, Upload } from 'lucide-react';
import { getImageError, IMAGE_ACCEPT, postApi } from '../api.js';

export default function SelfieCheck() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const fileInput = useRef(null);
  const cameraInput = useRef(null);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function selectPhoto(event) {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected || isChecking) return;
    const message = getImageError(selected);
    setError(message);
    setPreview('');
    setNote('');
    setFile(message ? null : selected);
  }

  async function checkPhoto() {
    if (!file || isChecking) return;
    setIsChecking(true);
    setError('');
    setNote('');
    const form = new FormData();
    form.append('image', file);

    try {
      const result = await postApi('health-check', form);
      setNote(result.note);
    } catch (error) {
      setError(error.message);
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 fade-in-section">
      <div className="text-center mb-16">
        <div className="inline-block bg-gradient-to-br from-pink-500 to-purple-600 p-4 rounded-2xl shadow-lg mb-6">
          <Smile className="h-12 w-12 text-white" />
        </div>
        <h1 className="text-5xl font-bold text-gray-900 mb-6">Selfie Photo Check</h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto">Get feedback on your photo’s lighting, framing, and focus.</p>
      </div>

      <div className="bg-white rounded-3xl shadow-2xl p-5 sm:p-10 mb-12 border border-gray-100 text-center">
        <div className="border-2 border-dashed border-purple-200 bg-purple-50 rounded-2xl p-6 sm:p-12 mb-8">
          {preview ? (
            <img src={preview} alt="Selfie preview" className="max-w-full max-h-80 mx-auto rounded-2xl" />
          ) : (
            <Camera className="mx-auto h-24 w-24 text-gray-400" />
          )}
        </div>
        <input type="file" ref={fileInput} accept={IMAGE_ACCEPT} onChange={selectPhoto} className="hidden" />
        <input type="file" ref={cameraInput} accept={IMAGE_ACCEPT} capture="user" onChange={selectPhoto} className="hidden" />
        <div className="flex flex-col sm:flex-row justify-center gap-4 mb-4">
          <button type="button" disabled={isChecking} onClick={() => fileInput.current?.click()}
            className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-purple-600 text-white font-bold rounded-2xl hover:bg-purple-700 disabled:opacity-50">
            <Upload className="h-6 w-6" /> Upload Photo
          </button>
          <button type="button" disabled={isChecking} onClick={() => cameraInput.current?.click()}
            className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 disabled:opacity-50">
            <Camera className="h-6 w-6" /> Take Selfie
          </button>
        </div>
        {file && (
          <button type="button" onClick={checkPhoto} disabled={isChecking}
            className="inline-flex items-center justify-center gap-3 mt-4 px-8 py-4 bg-emerald-600 text-white font-bold rounded-2xl hover:bg-emerald-700 disabled:opacity-50">
            {isChecking && <Loader className="h-6 w-6 animate-spin" />}
            {isChecking ? 'Checking Photo…' : 'Check Photo'}
          </button>
        )}
        {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
      </div>

      {note && (
        <div role="status" className="bg-white rounded-3xl shadow-2xl p-6 sm:p-10 border border-purple-100">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Photo Feedback</h2>
          <p className="text-xl text-gray-700">{note}</p>
        </div>
      )}
    </div>
  );
}
