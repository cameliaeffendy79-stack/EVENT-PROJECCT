import { useState } from "react";

export default function({ rating, setRating }: { rating: number, setRating: (r: number) => void }) {
  const [hasClicked, setHasClicked] = useState(false);

  const handleStarClick = (star: number) => {
    setRating(star);
    setHasClicked(true); // Tandai bahwa user sudah melakukan interaksi
  };
  
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => handleStarClick(star)}
          className="transition-transform hover:scale-110"
        >
          <span 
            className="material-symbols-outlined text-3xl" 
            style={{ 
              color: star <= rating 
                ? (hasClicked ? "#FFD700" : "var(--accent)") 
                : "var(--border)",
              
              fontVariationSettings: star <= rating ? '"FILL" 1' : '"FILL" 0'
            }}
          >
            star
          </span>
        </button>
      ))}
    </div>
  );
}