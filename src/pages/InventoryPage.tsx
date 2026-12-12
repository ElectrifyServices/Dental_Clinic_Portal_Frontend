import React from "react";
import { useModal } from "../contexts/ModalContext";
import { InventoryList } from "../components/Inventory/InventoryList";
import { useDeleteInventoryItemMutation } from "../hooks/inventory/useDeleteInventoryItemMutation";

export const InventoryPage: React.FC = () => {
  const { setActiveModal, setSelectedItemId, setSelectedItemForRestock, confirmDelete } = useModal();
  const deleteMutation = useDeleteInventoryItemMutation();

  return (
    <div className="space-y-6">
      <InventoryList
        inventory={[]}
        onAddItem={() => { setSelectedItemId(""); setActiveModal("inventoryForm"); }}
        onEditItem={(id: string) => { setSelectedItemId(id); setActiveModal("inventoryForm"); }}
        onDeleteItem={(id: string) => {
          confirmDelete("Delete Inventory Item", `Delete this item from inventory?`, async () => {
            try {
              await deleteMutation.mutateAsync({ id });
            } catch {
              // intentionally ignored
            }
          });
        }}
        onRestock={(item: unknown) => { setSelectedItemForRestock(item); setActiveModal("restockForm"); }}
        onConsume={(item: unknown) => { setSelectedItemForRestock(item); setActiveModal("consumeForm"); }}
        onAdjust={(item: unknown) => { setSelectedItemForRestock(item); setActiveModal("adjustForm"); }}
        onViewHistory={(item: unknown) => { setSelectedItemForRestock(item); setActiveModal("inventoryHistory"); }}
      />
    </div>
  );
};
