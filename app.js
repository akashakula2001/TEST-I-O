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

// Search and filtering DOM elements.
const searchInput =
  document.getElementById("searchInput") ||
  document.getElementById("searchBookmarks") ||
  document.getElementById("bookmarkSearch");

const searchEmptyState =
  document.getElementById("searchEmptyState") ||
  document.getElementById("noResultsState") ||
  document.getElementById("searchNoResults") ||
  document.getElementById("emptySearchState");

const clearSearchButton =
  document.getElementById("clearSearchBtn") ||
  document.getElementById("clearSearch") ||
  document.getElementById("clearSearchButton") ||
  document.getElementById("searchClear");

// In-memory query state for filtering bookmarks.
let searchQuery = "";

// Load any bookmarks saved by this browser.
let bookmarks = loadBookmarks();

// Initialize search interactions and render bookmarks.
initSearchListeners();
renderBookmarks();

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

function persistBookmarks(itemsToPersist = bookmarks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(itemsToPersist));
    return true;
  } catch (error) {
    showMessage("Could not save bookmarks in this browser.", true);
    return false;
  }
}

// Preserve backwards compatibility for callers expecting saveBookmarks.
function saveBookmarks() {
  return persistBookmarks(bookmarks);
}

function filterBookmarksByQuery(items = bookmarks, query = searchQuery) {
  const normalizedQuery = (query || "").trim().toLowerCase();
  if (!normalizedQuery) {
    return items;
  }

  return items.filter((bookmark) => {
    const title = (bookmark.title || "").toLowerCase();
    const url = (bookmark.url || "").toLowerCase();
    return title.includes(normalizedQuery) || url.includes(normalizedQuery);
  });
}

function getFilteredBookmarks() {
  return filterBookmarksByQuery(bookmarks, searchQuery);
}

function handleSearchQueryChange(event) {
  searchQuery = event.target.value;
  updateClearButtonVisibility();
  renderBookmarks();
}

function clearSearchQuery() {
  searchQuery = "";
  const input =
    searchInput ||
    document.getElementById("searchInput") ||
    document.getElementById("searchBookmarks") ||
    document.getElementById("bookmarkSearch");

  if (input) {
    input.value = "";
    input.focus();
  }

  updateClearButtonVisibility();
  renderBookmarks();
}

function updateClearButtonVisibility() {
  const clearBtn =
    clearSearchButton ||
    document.getElementById("clearSearchBtn") ||
    document.getElementById("clearSearch") ||
    document.getElementById("clearSearchButton") ||
    document.getElementById("searchClear");

  if (clearBtn) {
    clearBtn.hidden = searchQuery.length === 0;
  }
}

function initSearchListeners() {
  const input =
    searchInput ||
    document.getElementById("searchInput") ||
    document.getElementById("searchBookmarks") ||
    document.getElementById("bookmarkSearch");

  if (input) {
    input.addEventListener("input", handleSearchQueryChange);
  }

  const clearBtn =
    clearSearchButton ||
    document.getElementById("clearSearchBtn") ||
    document.getElementById("clearSearch") ||
    document.getElementById("clearSearchButton") ||
    document.getElementById("searchClear");

  if (clearBtn) {
    clearBtn.addEventListener("click", clearSearchQuery);
  }

  updateClearButtonVisibility();
}

function addBookmarkAndRefresh(newBookmark) {
  const bookmarkRecord = {
    ...newBookmark,
    id: newBookmark.id || createBookmarkId(),
  };

  const previousBookmarks = bookmarks;
  bookmarks = [bookmarkRecord, ...bookmarks];

  if (!persistBookmarks(bookmarks)) {
    bookmarks = previousBookmarks;
    return false;
  }

  renderBookmarks();
  return true;
}

function deleteBookmarkAndRefresh(bookmarkId) {
  const previousBookmarks = bookmarks;
  bookmarks = bookmarks.filter((bookmark) => bookmark.id !== bookmarkId);

  if (!persistBookmarks(bookmarks)) {
    // Keep displayed and stored list unchanged if saving failed.
    bookmarks = previousBookmarks;
    return false;
  }

  renderBookmarks();
  showMessage("Bookmark removed.");
  return true;
}

function removeBookmark(bookmarkId) {
  return deleteBookmarkAndRefresh(bookmarkId);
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

function renderBookmarks() {
  const filteredBookmarks = getFilteredBookmarks();

  // Clear the old cards before drawing the current filtered list.
  bookmarkList.replaceChildren();

  filteredBookmarks.forEach((bookmark) => {
    bookmarkList.appendChild(createBookmarkCard(bookmark));
  });

  const count = filteredBookmarks.length;
  bookmarkCount.textContent =
    count === 1 ? "1 bookmark" : `${count} bookmarks`;

  const hasTotalBookmarks = bookmarks.length > 0;
  const hasMatches = filteredBookmarks.length > 0;

  if (emptyState) {
    emptyState.hidden = hasTotalBookmarks;
  }

  const searchEmptyElement =
    searchEmptyState ||
    document.getElementById("searchEmptyState") ||
    document.getElementById("noResultsState") ||
    document.getElementById("searchNoResults") ||
    document.getElementById("emptySearchState");

  if (searchEmptyElement) {
    searchEmptyElement.hidden = !hasTotalBookmarks || hasMatches;
  }

  updateClearButtonVisibility();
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
    deleteBookmarkAndRefresh(bookmark.id);
  });

  actions.appendChild(removeButton);
  card.append(topRow, title, link, actions);

  return card;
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
  } catch (error) {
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

  if (!addBookmarkAndRefresh(newBookmark)) {
    return;
  }

  bookmarkForm.reset();
  titleInput.focus();
  showMessage("Bookmark saved.");
});
