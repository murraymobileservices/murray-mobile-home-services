(() => {
	// Configuration
	const CONFIG = {
		BREAKPOINTS: {
			MOBILE: 1023.5,
		},
		SELECTORS: {
			body: "body",
			navigation: "#cs-navigation",
			hamburger: "#cs-navigation .cs-toggle",
			menuWrapper: "#cs-ul-wrapper",
			dropdownToggle: ".cs-dropdown-toggle",
			dropdown: ".cs-dropdown",
			dropdownMenu: ".cs-drop-ul",
			navButton: ".cs-nav-button",
			darkModeToggle: "#dark-mode-toggle",
		},
		CLASSES: {
			active: "cs-active",
			menuOpen: "cs-open",
		},
	};

	// DOM Elements
	const elements = {
		body: document.querySelector(CONFIG.SELECTORS.body),
		navigation: document.querySelector(CONFIG.SELECTORS.navigation),
		hamburger: document.querySelector(CONFIG.SELECTORS.hamburger),
		menuWrapper: document.querySelector(CONFIG.SELECTORS.menuWrapper),
		navButton: document.querySelector(CONFIG.SELECTORS.navButton),
		darkModeToggle: document.querySelector(CONFIG.SELECTORS.darkModeToggle),
	};

	// Utilities
	const isMobile = () => window.matchMedia(`(max-width: ${CONFIG.BREAKPOINTS.MOBILE}px)`).matches;

	const toggleAttribute = (element, attribute, value1 = "true", value2 = "false") => {
		if (!element) return;
		const current = element.getAttribute(attribute);
		element.setAttribute(attribute, current === value1 ? value2 : value1);
	};

	const toggleInert = (element) => element && (element.inert = !element.inert);

	// Dropdown Management
	const dropdownManager = {
		close(dropdown, shouldFocus = false) {
			if (!dropdown || !dropdown.classList.contains(CONFIG.CLASSES.active)) return false;

			dropdown.classList.remove(CONFIG.CLASSES.active);
			const button = dropdown.querySelector(CONFIG.SELECTORS.dropdownToggle);
			const menu = dropdown.querySelector(CONFIG.SELECTORS.dropdownMenu);

			if (button) {
				button.setAttribute("aria-expanded", "false");
				shouldFocus && button.focus();
			}

			if (menu) {
				menu.inert = true;
			}

			return true;
		},

		toggle(element) {
			element.classList.toggle(CONFIG.CLASSES.active);
			const button = element.querySelector(CONFIG.SELECTORS.dropdownToggle);
			const menu = element.querySelector(CONFIG.SELECTORS.dropdownMenu);

			button && toggleAttribute(button, "aria-expanded");
			menu && toggleInert(menu);
		},

		closeAll() {
			if (!elements.navigation) return false;
			let closed = false;

			elements.navigation.querySelectorAll(`${CONFIG.SELECTORS.dropdown}.${CONFIG.CLASSES.active}`).forEach((dropdown) => {
				this.close(dropdown, true);
				closed = true;
			});

			return closed;
		},
	};

	// Menu Management
	const menuManager = {
		toggle() {
			if (!elements.hamburger || !elements.navigation) return;

			const isClosing = elements.navigation.classList.contains(CONFIG.CLASSES.active);

			[elements.hamburger, elements.navigation].forEach((el) => el.classList.toggle(CONFIG.CLASSES.active));
			elements.body.classList.toggle(CONFIG.CLASSES.menuOpen);
			toggleAttribute(elements.hamburger, "aria-expanded");

			// Only manage inert state on mobile devices
			if (elements.menuWrapper && isMobile()) {
				toggleInert(elements.menuWrapper);
			}

			// When closing the mobile menu, also close any open dropdowns
			isClosing && dropdownManager.closeAll();
		},
	};

	// Keyboard Management
	const keyboardManager = {
		handleEscape() {
			if (!elements.navigation) return;

			// Close any open dropdown menus first
			const dropdownsClosed = dropdownManager.closeAll();
			if (dropdownsClosed) return;

			// Then close hamburger menu if open
			if (elements.hamburger && elements.hamburger.classList.contains(CONFIG.CLASSES.active)) {
				menuManager.toggle();
				elements.hamburger.focus();
			}
		},
	};

	// Event Management
	const eventManager = {
		handleDropdownClick(event) {
			if (!isMobile()) return;

			const button = event.target.closest(CONFIG.SELECTORS.dropdownToggle);
			if (!button) return;

			event.preventDefault();
			const dropdown = button.closest(CONFIG.SELECTORS.dropdown);
			if (dropdown) {
				dropdownManager.toggle(dropdown);
			}
		},

		handleDropdownKeydown(event) {
			if (event.key !== "Enter" && event.key !== " ") return;

			const button = event.target.closest(CONFIG.SELECTORS.dropdownToggle);
			if (!button) return;

			event.preventDefault();
			const dropdown = button.closest(CONFIG.SELECTORS.dropdown);
			if (dropdown) {
				dropdownManager.toggle(dropdown);
			}
		},

		handleFocusOut(event) {
			setTimeout(() => {
				if (!event.relatedTarget) return;

				const dropdown = event.target.closest(CONFIG.SELECTORS.dropdown);
				if (dropdown?.classList.contains(CONFIG.CLASSES.active) && !dropdown.contains(event.relatedTarget)) {
					dropdownManager.close(dropdown);
				}
			}, 10);
		},

		handleMobileFocus(event) {
			if (!isMobile() || !elements.navigation.classList.contains(CONFIG.CLASSES.active)) return;
			if (elements.menuWrapper.contains(event.target) || elements.hamburger.contains(event.target)) return;

			menuManager.toggle();
		},

		handleDropdownHover(event) {
			if (isMobile()) return; // Only apply hover behavior on desktop

			const dropdown = event.target.closest(CONFIG.SELECTORS.dropdown);
			if (!dropdown) return;

			const menu = dropdown.querySelector(CONFIG.SELECTORS.dropdownMenu);
			if (!menu) return;

			if (event.type === "mouseenter") {
				menu.inert = false;
			} else if (event.type === "mouseleave") {
				// Only set inert=true if mouse is leaving the entire dropdown area
				// Use setTimeout to allow mouseleave/mouseenter events to complete
				setTimeout(() => {
					// Check if mouse is still over the dropdown or its menu
					if (!dropdown.matches(":hover")) {
						menu.inert = true;
					}
				}, 1);
			}
		},
	};

	// Initialization & Setup
	const init = {
		inertState() {
			if (!elements.menuWrapper) return;

			// On mobile, menu starts closed, so set inert=true
			// On desktop, menu is always visible, so set inert=false
			elements.menuWrapper.inert = isMobile();

			// Initialize dropdown menus - they start closed, so inert=true on all devices
			if (elements.navigation) {
				const dropdownMenus = elements.navigation.querySelectorAll(CONFIG.SELECTORS.dropdownMenu);
				dropdownMenus.forEach((dropdown) => {
					dropdown.inert = true;
				});
			}
		},

		eventListeners() {
			if (!elements.hamburger || !elements.navigation) return;

			// Hamburger menu
			elements.hamburger.addEventListener("click", menuManager.toggle);
			elements.navigation.addEventListener("click", (e) => {
				if (e.target === elements.navigation && elements.navigation.classList.contains(CONFIG.CLASSES.active)) {
					menuManager.toggle();
				}
			});

			// Dropdown delegation
			elements.navigation.addEventListener("click", eventManager.handleDropdownClick);
			elements.navigation.addEventListener("keydown", eventManager.handleDropdownKeydown);
			elements.navigation.addEventListener("focusout", eventManager.handleFocusOut);

			// Desktop hover listeners for inert management
			elements.navigation.addEventListener("mouseenter", eventManager.handleDropdownHover, true);
			elements.navigation.addEventListener("mouseleave", eventManager.handleDropdownHover, true);

			// Global events
			document.addEventListener("keydown", (e) => e.key === "Escape" && keyboardManager.handleEscape());
			document.addEventListener("focusin", eventManager.handleMobileFocus);

			// Resize handling
			window.addEventListener("resize", () => {
				this.inertState();
				if (!isMobile() && elements.navigation.classList.contains(CONFIG.CLASSES.active)) {
					menuManager.toggle();
				}
			});
		},
	};

	// Initialize navigation system
	init.inertState();
	init.eventListeners();
})();

// Tertiary Dropdown Extension - Simply copy and paste this script at the end of you nav.js file.
(() => {
	"use strict";

	// Configuration
	const CONFIG = {
		BREAKPOINTS: {
			MOBILE: 1023.5,
		},
		SELECTORS: {
			navigation: "#cs-navigation",
			tertiaryDropdown: ".cs-drop-li.cs-drop3-main",
			tertiaryDropdownActive: ".cs-drop-li.drop3-active",
			dropdownToggle: ".cs-dropdown-toggle",
			dropdown: ".cs-dropdown",
		},
		CLASSES: {
			active: "cs-active",
			dropdown: "cs-dropdown",
			tertiaryActive: "drop3-active",
		},
	};

	// DOM Elements
	const elements = {
		navigation: document.querySelector(CONFIG.SELECTORS.navigation),
	};

	// Early exit if no navigation found
	if (!elements.navigation) return;

	// Cache tertiary dropdowns
	const tertiaryDropdowns = elements.navigation.querySelectorAll(CONFIG.SELECTORS.tertiaryDropdown);
	if (!tertiaryDropdowns.length) return;

	// Utilities
	const isMobile = () => window.matchMedia(`(max-width: ${CONFIG.BREAKPOINTS.MOBILE}px)`).matches;

	const toggleAttribute = (element, attribute, value1 = "true", value2 = "false") => {
		if (!element) return;
		const current = element.getAttribute(attribute);
		element.setAttribute(attribute, current === value1 ? value2 : value1);
	};

	// Tertiary Dropdown Management
	const tertiaryManager = {
		toggle(element) {
			element.classList.toggle(CONFIG.CLASSES.tertiaryActive);
			const button = element.querySelector(CONFIG.SELECTORS.dropdownToggle);
			button && toggleAttribute(button, "aria-expanded");
		},

		closeAll() {
			if (!elements.navigation) return false;
			let closed = false;

			elements.navigation.querySelectorAll(CONFIG.SELECTORS.tertiaryDropdownActive).forEach((dropdown) => {
				dropdown.classList.remove(CONFIG.CLASSES.tertiaryActive);
				const button = dropdown.querySelector(CONFIG.SELECTORS.dropdownToggle);
				button && button.setAttribute("aria-expanded", "false");
				closed = true;
			});

			return closed;
		},
	};

	// Keyboard Management
	const keyboardManager = {
		handleEscape(event) {
			if (event.key !== "Escape") return;

			// Close tertiary dropdowns first
			const tertiaryDropdowns = elements.navigation.querySelectorAll(CONFIG.SELECTORS.tertiaryDropdownActive);
			if (tertiaryDropdowns.length > 0) {
				tertiaryDropdowns.forEach((dropdown) => {
					dropdown.classList.remove(CONFIG.CLASSES.tertiaryActive);
					const button = dropdown.querySelector(CONFIG.SELECTORS.dropdownToggle);
					if (button) {
						button.setAttribute("aria-expanded", "false");
						button.focus();
					}
				});
				event.stopPropagation();
			}
		},
	};

	// Event Management
	const eventManager = {
		handleTertiaryInteraction(event) {
			const button = event.target.closest(CONFIG.SELECTORS.dropdownToggle);
			if (!button) return;

			const tertiary = button.closest(CONFIG.SELECTORS.tertiaryDropdown);
			if (!tertiary) return;

			// Handle click events (mobile only)
			if (event.type === "click" && isMobile()) {
				event.preventDefault();
				event.stopPropagation();
				tertiaryManager.toggle(tertiary);
			}

			// Handle keyboard events
			if (event.type === "keydown" && (event.key === "Enter" || event.key === " ")) {
				event.preventDefault();
				event.stopPropagation();
				tertiaryManager.toggle(tertiary);
			}
		},

		handleTertiaryFocus(event) {
			if (event.type === "focusout") {
				setTimeout(() => {
					if (!event.relatedTarget) return;

					const tertiary = event.target.closest(CONFIG.SELECTORS.tertiaryDropdown);
					if (tertiary?.classList.contains(CONFIG.CLASSES.tertiaryActive) && !tertiary.contains(event.relatedTarget)) {
						tertiaryManager.toggle(tertiary);
					}
				}, 10);
			}
		},
	};

	// Observer Management
	const observerManager = {
		create() {
			return new MutationObserver((mutations) => {
				mutations.forEach((mutation) => {
					if (mutation.type === "attributes" && mutation.attributeName === "class") {
						const target = mutation.target;
						if (target.classList.contains(CONFIG.CLASSES.dropdown) && !target.classList.contains(CONFIG.CLASSES.active)) {
							// Parent dropdown closed, close any tertiary dropdowns inside
							const tertiaryDropdowns = target.querySelectorAll(CONFIG.SELECTORS.tertiaryDropdownActive);
							tertiaryDropdowns.forEach((dropdown) => {
								dropdown.classList.remove(CONFIG.CLASSES.tertiaryActive);
								const button = dropdown.querySelector(CONFIG.SELECTORS.dropdownToggle);
								button && button.setAttribute("aria-expanded", "false");
							});
						}
					}
				});
			});
		},

		observe(observer) {
			elements.navigation.querySelectorAll(CONFIG.SELECTORS.dropdown).forEach((dropdown) => {
				observer.observe(dropdown, { attributes: true, attributeFilter: ["class"] });
			});
		},
	};

	// Initialization & Setup
	const init = {
		eventListeners() {
			// Tertiary dropdown event delegation on the main navigation element
			elements.navigation.addEventListener("click", eventManager.handleTertiaryInteraction, true);
			elements.navigation.addEventListener("keydown", eventManager.handleTertiaryInteraction, true);
			elements.navigation.addEventListener("focusout", eventManager.handleTertiaryFocus, true);

			// Enhanced escape handling with higher priority
			document.addEventListener("keydown", keyboardManager.handleEscape, true);
		},

		observer() {
			const observer = observerManager.create();
			observerManager.observe(observer);
		},
	};

	// Initialize tertiary dropdown system
	init.eventListeners();
	init.observer();
})();