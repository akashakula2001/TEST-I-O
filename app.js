// Keep bookmarks in this browser under this storage key.
const STORAGE_KEY = "bookmark-manager.bookmarks.v1";

const DEFAULT_BOOKMARKS = [
  {
    id: "default-google",
    title: "Google",
    url: "https://www.google.com/",
    category: "General",
  },
  {
    id: "default-reddit",
    title: "Reddit",
    url: "https://www.reddit.com/",
    category: "General",
  },
  {
    id: "default-x",
    title: "X",
    url: "https://x.com/",
    category: "General",
  },
  {
    id: "default-youtube",
    title: "YouTube",
    url: "https://www.youtube.com/",
    category: "General",
  },
  {
    id: "default-meta",
    title: "Meta",
    url: "https://www.meta.com/",
    category: "General",
  },
];

// Connect JavaScript to the elements in index.html.
const bookmarkForm = document.getElementById("bookmarkForm");
const titleInput = document.getElementById("bookmarkTitle");
const urlInput = document.getElementById("bookmarkUrl");
const categoryInput = document.getElementById("bookmarkCategory");
const bookmarkList = document.getElementById("bookmarkList");
const bookmarkCount = document.getElementById("bookmarkCount");
const emptyState = document.getElementById("emptyState");
const formMessage = document.getElementById("formMessage");
const searchInput =
  document.getElementById("searchInput") ||
  document.getElementById("searchBookmarks") ||
  document.getElementById("bookmarkSearch") ||
  document.querySelector('input[type="search"]');
const clearSearchBtn = document.getElementById("clearSearchBtn");

// Track active search filter state.
let currentSearchQuery = "";

// Load any bookmarks saved by this browser.
let bookmarks = loadBookmarks();

// Draw the saved bookmarks when the page opens.
renderBookmarks();
updateClearButtonVisibility();

// Attach listeners to search input and clear button.
if (searchInput) {
  searchInput.addEventListener("input", () => {
    updateClearButtonVisibility();
  });
  searchInput.addEventListener("input", debounce(handleSearchInput, 300));
  searchInput.addEventListener("search", () => {
    updateClearButtonVisibility();
    handleSearchInput(searchInput.value);
  });
}

if (clearSearchBtn) {
  clearSearchBtn.addEventListener("click", () => {
    if (searchInput) {
      searchInput.value = "";
      searchInput.focus();
    }
    currentSearchQuery = "";
    updateClearButtonVisibility();
    renderBookmarks();
  });
}

function updateClearButtonVisibility() {
  if (clearSearchBtn) {
    const hasValue = Boolean(searchInput && searchInput.value.length > 0);
    clearSearchBtn.hidden = !hasValue;
  }
}

function debounce(func, delay = 300) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
}

function filterBookmarks(query) {
  if (!query || typeof query !== "string") {
    return bookmarks;
  }
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    return bookmarks;
  }

  return bookmarks.filter((bookmark) => {
    const title = (bookmark.title || "").toLowerCase();
    const url = (bookmark.url || "").toLowerCase();
    const category = (bookmark.category || "").toLowerCase();
    return (
      title.includes(normalizedQuery) ||
      url.includes(normalizedQuery) ||
      category.includes(normalizedQuery)
    );
  });
}

function handleSearchInput(event) {
  const query =
    event && event.target && typeof event.target.value === "string"
      ? event.target.value
      : typeof event === "string"
      ? event
      : searchInput
      ? searchInput.value
      : "";
  currentSearchQuery = query;
  updateClearButtonVisibility();
  const filtered = filterBookmarks(query);
  renderBookmarks(filtered);
}

function loadBookmarks() {
  try {
    const savedValue = localStorage.getItem(STORAGE_KEY);

    // Seed the collection the first time the app runs in this browser.
    if (savedValue === null) {
      const defaults = DEFAULT_BOOKMARKS.map((bookmark) => ({ ...bookmark }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }

    const parsedValue = JSON.parse(savedValue);
    return Array.isArray(parsedValue) ? parsedValue : [];
  } catch (error) {
    showMessage("Could not load bookmarks from this browser.", true);
    return DEFAULT_BOOKMARKS.map((bookmark) => ({ ...bookmark }));
  }
}

function saveBookmarks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
    return true;
  }
  catch (error) {
    showMessage("Could not save bookmarks in this browser.", true);
    return false;
  }
}

function createBookmarkId() {
  // Use a browser-generated ID, with a fallback for older browsers.
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function showMessage(message, isError = false) {
  formMessage.textContent = message;
  formMessage.classList.toggle("error", isError);
}

function renderBookmarks(items = filterBookmarks(currentSearchQuery)) {
  // Clear the old cards before drawing the current saved list.
  bookmarkList.replaceChildren();

  items.forEach((bookmark) => {
    bookmarkList.appendChild(createBookmarkCard(bookmark));
  });

  const count = items.length;
  bookmarkCount.textContent =
    count === 1 ? "1 bookmark" : `${count} bookmarks`;

  emptyState.hidden = count > 0;
}

function createBookmarkCard(bookmark) {
  const card = document.createElement("article");
  card.className = "bookmark-card";

  const topRow = document.createElement("div");
  topRow.className = "bookmark-card-top";

  const category = document.createElement("span");
  category.className = "bookmark-category";
  category.textContent = bookmark.category || "General";

  topRow.appendChild(category);

  const title = document.createElement("h3");
  title.className = "bookmark-title";
  title.textContent = bookmark.title;

  const link = document.createElement("a");
  link.className = "bookmark-url";
  link.href = bookmark.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = bookmark.url;
  link.setAttribute("aria-label", `Open ${bookmark.title} in a new tab`);

  const actions = document.createElement("div");
  actions.className = "bookmark-actions";

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "delete-button";
  removeButton.textContent = "Remove";
  removeButton.setAttribute("aria-label", `Remove ${bookmark.title}`);

  removeButton.addEventListener("click", () => {
    removeBookmark(bookmark.id);
  });

  actions.appendChild(removeButton);
  card.append(topRow, title, link, actions);

  return card;
}

function removeBookmark(bookmarkId) {
  const previousBookmarks = bookmarks;

  bookmarks = bookmarks.filter((bookmark) => bookmark.id !== bookmarkId);

  if (!saveBookmarks()) {
    // Keep the displayed list unchanged if saving failed.
    bookmarks = previousBookmarks;
    return;
  }

  renderBookmarks();
  showMessage("Bookmark removed.");
}

bookmarkForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const rawUrl = urlInput.value.trim();
  const category = categoryInput.value;

  if (!title || !rawUrl) {
    showMessage("Enter both a name and a website address.", true);
    return;
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(rawUrl);
  }
  catch (error) {
    showMessage("Enter a valid website address.", true);
    return;
  }

  // Only allow regular web links.
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    showMessage("The address must start with http:// or https://.", true);
    return;
  }

  const newBookmark = {
    id: createBookmarkId(),
    title,
    url: parsedUrl.href,
    category,
  };

  bookmarks = [newBookmark, ...bookmarks];

  if (!saveBookmarks()) {
    bookmarks = bookmarks.filter((bookmark) => bookmark.id !== newBookmark.id);
    return;
  }

  renderBookmarks();
  bookmarkForm.reset();
  titleInput.focus();
  showMessage("Bookmark saved.");
});