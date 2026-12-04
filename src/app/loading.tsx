export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 flex items-center justify-center overflow-hidden">
      <div className="relative">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-40 w-40 rounded-full bg-amber-200/30 dark:bg-amber-500/20 blur-3xl animate-pulse"></div>
        </div>

        <div className="relative flex flex-col items-center gap-8">
          <div className="relative">
            <svg
              className="w-32 h-32"
              viewBox="0 0 100 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="20"
                y="25"
                width="60"
                height="50"
                rx="3"
                className="fill-gray-200 dark:fill-gray-800"
              />
              
              <rect
                x="30"
                y="35"
                width="15"
                height="2"
                rx="1"
                className="fill-amber-600 dark:fill-amber-500 animate-pulse [animation-delay:-0.3s]"
              />
              <rect
                x="30"
                y="42"
                width="20"
                height="2"
                rx="1"
                className="fill-amber-600 dark:fill-amber-500 animate-pulse [animation-delay:-0.2s]"
              />
              <rect
                x="30"
                y="49"
                width="18"
                height="2"
                rx="1"
                className="fill-amber-600 dark:fill-amber-500 animate-pulse [animation-delay:-0.1s]"
              />
              <rect
                x="30"
                y="56"
                width="25"
                height="2"
                rx="1"
                className="fill-amber-600 dark:fill-amber-500 animate-pulse"
              />
              <rect
                x="30"
                y="63"
                width="22"
                height="2"
                rx="1"
                className="fill-amber-600 dark:fill-amber-500 animate-pulse [animation-delay:0.1s]"
              />

              <path
                d="M 50 20 L 45 30 L 55 30 Z"
                className="fill-amber-600 dark:fill-amber-500 animate-bounce"
              />

              <circle
                cx="70"
                cy="45"
                r="8"
                className="fill-amber-500 dark:fill-amber-400 animate-pulse [animation-delay:-0.15s]"
              />
              <path
                d="M 66 47 L 68 49 L 74 43"
                className="stroke-white dark:stroke-gray-900 stroke-[2] fill-none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="flex gap-2">
              <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-500 animate-bounce [animation-delay:-0.3s]"></div>
              <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-500 animate-bounce [animation-delay:-0.15s]"></div>
              <div className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-500 animate-bounce"></div>
            </div>
            
            <p className="text-base font-semibold text-gray-700 dark:text-gray-300 animate-pulse">
              Preparing your dashboard...
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
