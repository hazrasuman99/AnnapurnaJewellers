export default function ImageUploader({ images, setImages }: any) {
  function handleFiles(e: any) {
    setImages([...images, ...Array.from(e.target.files)]);
  }

  return (
    <div className="mb-6">
      <h2 className="text-xl font-semibold mb-2">Product Images</h2>

      <input type="file" multiple onChange={handleFiles} />

      <p className="text-sm mt-2">{images.length} image(s) selected</p>
    </div>
  );
}
