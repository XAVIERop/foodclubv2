import { useDroppable } from '@dnd-kit/core';

interface DroppableCategoryProps {
  id: string;
  children: React.ReactNode;
  className?: string;
}

export function DroppableCategory({ id, children, className = '' }: DroppableCategoryProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `category-${id}`,
  });

  return (
    <div
      ref={setNodeRef}
      className={className}
      style={{
        minHeight: isOver ? '100px' : 'auto',
        transition: 'min-height 0.2s',
      }}
    >
      {children}
      {isOver && (
        <div className="mt-2 p-4 border-2 border-dashed border-blue-400 bg-blue-50 rounded-lg text-center text-blue-600 text-sm">
          Drop item here to move to this category
        </div>
      )}
    </div>
  );
}
