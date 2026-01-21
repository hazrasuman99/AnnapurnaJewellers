import CreateProduct from "../../pages/admin/CreateProduct";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function CreateProductModal({ open, onClose }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white w-full max-w-5xl max-h-[90vh] rounded-lg shadow-xl overflow-y-auto relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-4 text-gray-500 text-xl"
        >
          ×
        </button>

        {/* Content */}
        <div className="p-6">
          <CreateProduct />
        </div>
      </div>
    </div>
  );
}
