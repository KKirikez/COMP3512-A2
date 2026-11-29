const PRODUCTS_URL = "https://dummyjson.com/products?limit=100";
const DEFAULT_SORT = "title-asc";

let allProducts = [];

// Initizlizes toast timer variable
let toastTimer = null;

// Load products from localStorage if available, otherwise fetch from API and store in localStorage
async function loadProducts() {
  const stored = localStorage.getItem("products");
  if (stored) {
    allProducts = JSON.parse(stored);
    return;
  }
  try {
    const response = await fetch(PRODUCTS_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    allProducts = (await response.json()).products;
    localStorage.setItem("products", JSON.stringify(allProducts));
  } catch (error) {
    console.error(error);
    showToast("Couldn't load products. Please try again later.");
  }
}

// Load cart from localStorage, or initialize as empty array if not present
let cart = JSON.parse(localStorage.getItem("cart")) ?? [];

// Univeral code to render a view and change nav buttons
function renderView(view) {
  const views = document.querySelectorAll(".view");
  views.forEach((v) => {
    v.classList.add("hidden");
  });
  document.querySelector(`#${view}`).classList.remove("hidden");

  const navButtons = {
    homeView: "#homeButton",
    browseView: "#browseButton",
    shoppingCartView: "#cartButton",
  };
  Object.entries(navButtons).forEach(([viewId, buttonId]) => {
    document
      .querySelector(buttonId)
      .classList.toggle("activeNav", viewId === view);
  });
}

// Run when adding to cart. Updates count in header and saves contents to local storage
function updateCartCount() {
  const cartCount = document.querySelector("#cartCount");
  cartCount.textContent = cart.length;
  cartCount.classList.toggle("invisible", cart.length === 0);
  localStorage.setItem("cart", JSON.stringify(cart));
}

// Takes rating and turns into stars
function createStars(rating) {
  const stars = document.createElement("div");
  stars.classList.add("stars");
  stars.title = `${rating} / 5`;
  const rounded = Math.round(rating * 2) / 2;

  for (let i = 1; i <= 5; i++) {
    const star = document.createElement("img");
    star.classList.add("star");
    if (rounded >= i) {
      star.src = "assets/star_full.svg";
      star.classList.add("fullStar");
    } else if (rounded >= i - 0.5) {
      star.src = "assets/star_half.svg";
    } else {
      star.src = "assets/star.svg";
    }
    star.alt = "";
    stars.appendChild(star);
  }
  return stars;
}

// Random product function for home page
function pickRandomProducts(count) {
  const remaining = [...allProducts];
  const picked = [];
  while (picked.length < count && remaining.length > 0) {
    const index = Math.floor(Math.random() * remaining.length);
    picked.push(remaining.splice(index, 1)[0]);
  }
  return picked;
}

// Draws the featured product card for home page
function createFeaturedCard(product) {
  const card = document.createElement("div");
  const label = document.createElement("span");
  const image = document.createElement("img");
  const title = document.createElement("h3");
  const price = document.createElement("p");
  const buyButton = document.createElement("button");

  card.classList.add("featuredCard");
  label.classList.add("featuredLabel");
  image.classList.add("featuredImage");
  buyButton.classList.add("buyNowButton");

  label.textContent = "FEATURED";
  image.src = product.images[0];
  image.alt = product.title;
  title.textContent = product.brand
    ? `The ${product.title} from ${product.brand}!`
    : `The ${product.title}!`;
  price.textContent = `$${product.price.toFixed(2)}`;
  const buyButtonText = document.createElement("h3");
  buyButtonText.textContent = "BUY IT NOW";
  buyButton.appendChild(buyButtonText);
  buyButton.addEventListener("click", (e) => {
    e.stopPropagation();
    cart.push(product);
    cartView();
  });
  card.addEventListener("click", () => {
    showSingleProduct(product.id);
  });

  card.appendChild(label);
  card.appendChild(image);
  card.appendChild(title);
  card.appendChild(price);
  card.appendChild(createStars(product.rating));
  card.appendChild(buyButton);
  return card;
}

// Renders home view
function homeView() {
  renderView("homeView");
  const featuredSection = document.querySelector("#featured");
  featuredSection.innerHTML = "";
  pickRandomProducts(3).forEach((product) => {
    featuredSection.appendChild(createFeaturedCard(product));
  });
}

// gets categories from all products without dupliucates 
function getCategories() {
  return [...new Set(allProducts.map((p) => p.category))];
}

// Formats category names for display
function formatCategory(category) {
  return category.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// Draws category filters in the sidebar
function buildCategoryFilters() {
  const categoryFilters = document.querySelector("#categoryFilters");
  getCategories().forEach((category) => {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.classList.add("filterCheckbox");
    checkbox.type = "checkbox";
    checkbox.value = category;
    checkbox.addEventListener("change", browseView);
    label.classList.add("categoryFilter");
    label.appendChild(checkbox);
    label.append(formatCategory(category));
    categoryFilters.appendChild(label);
  });
}

// Code for rating display in sidebar
function updateRatingDisplay() {
  const value = Number(document.querySelector("#ratingSlider").value);
  document
    .querySelector("#ratingSliderBox")
    .style.setProperty("--pos", (value - 1) / 4);
  const ratingDisplay = document.querySelector("#ratingDisplay");
  ratingDisplay.innerHTML = "";
  ratingDisplay.appendChild(createStars(value));
  if (value != 5) {
    ratingDisplay.append(`${value}+ stars`);
  } else {
    ratingDisplay.append(`${value} stars`);
  }
}

// Renders the filter chips at the top of the browse view
function renderFilterChips() {
  const filterChips = document.querySelector("#filterChips");
  filterChips.innerHTML = "";

  const addChip = (text, remove) => {
    const chip = document.createElement("button");
    chip.classList.add("filterChip");
    chip.textContent = text;
    chip.setAttribute("aria-label", `Remove filter ${text}`);
    const cross = document.createElement("span");
    cross.textContent = "×";
    cross.setAttribute("aria-hidden", "true");
    chip.appendChild(cross);
    chip.addEventListener("click", () => {
      remove();
      browseView();
    });
    filterChips.appendChild(chip);
  };

  const searchInput = document.querySelector("#sidebarSearch");
  if (searchInput.value.trim() !== "") {
    addChip(`"${searchInput.value.trim()}"`, () => (searchInput.value = ""));
  }

  document
    .querySelectorAll("#categoryFilters input:checked")
    .forEach((input) => {
      addChip(formatCategory(input.value), () => (input.checked = false));
    });

  const ratingSlider = document.querySelector("#ratingSlider");
  if (Number(ratingSlider.value) > 1) {
    const plus = ratingSlider.value === "5" ? "" : "+";
    addChip(`${ratingSlider.value}${plus} stars`, () => {
      ratingSlider.value = 1;
      updateRatingDisplay();
    });
  }

  const minPrice = document.querySelector("#minPrice");
  if (minPrice.value !== "") {
    addChip(`Over $${minPrice.value}`, () => (minPrice.value = ""));
  }
  const maxPrice = document.querySelector("#maxPrice");
  if (maxPrice.value !== "") {
    addChip(`Under $${maxPrice.value}`, () => (maxPrice.value = ""));
  }

  const sorted = document.querySelector("#sortSelect").value !== DEFAULT_SORT;
  document
    .querySelector("#activeFilters")
    .classList.toggle("hidden", filterChips.childElementCount === 0 && !sorted);
}

// Clears all filters in browse view
function clearAllFilters() {
  document.querySelector("#sortSelect").value = DEFAULT_SORT;
  document
    .querySelectorAll("#categoryFilters input")
    .forEach((input) => (input.checked = false));
  document.querySelector("#ratingSlider").value = 1;
  document.querySelector("#minPrice").value = "";
  document.querySelector("#maxPrice").value = "";
  document.querySelector("#sidebarSearch").value = "";
  updateRatingDisplay();
  browseView();
}

// Renders browse view
function browseView() {
  renderView("browseView");

  const selectedCategories = [
    ...document.querySelectorAll("#categoryFilters input:checked"),
  ].map((input) => input.value);
  let products = allProducts;
  if (selectedCategories.length > 0) {
    products = products.filter((p) => selectedCategories.includes(p.category));
  }
  const minRating = Number(document.querySelector("#ratingSlider").value);
  products = products.filter((p) => Math.round(p.rating * 2) / 2 >= minRating);
  const minPrice = document.querySelector("#minPrice").value;
  const maxPrice = document.querySelector("#maxPrice").value;
  if (minPrice !== "") {
    products = products.filter((p) => p.price >= Number(minPrice));
  }
  if (maxPrice !== "") {
    products = products.filter((p) => p.price <= Number(maxPrice));
  }
  const search = document
    .querySelector("#sidebarSearch")
    .value.trim()
    .toLowerCase();
  if (search !== "") {
    products = products.filter((p) => p.title.toLowerCase().includes(search));
  }

  renderFilterChips();
  document
    .querySelector("#noResults")
    .classList.toggle("hidden", products.length > 0);

  const itemBoxes = document.querySelector("#itemBoxes");
  itemBoxes.innerHTML = "";

  const sortValue = document.querySelector("#sortSelect").value;
  if (sortValue) {
    const sortedBox = document.createElement("div");
    sortedBox.classList.add("categoryBox");
    sortProducts(products, sortValue).forEach((product) => {
      sortedBox.appendChild(createProductCard(product));
    });
    itemBoxes.appendChild(sortedBox);
    return;
  }

  const categories = getCategories();
  const categoryBoxes = new Map();
  categories.forEach((category) => {
    const categoryBox = document.createElement("div");
    const categoryHeader = document.createElement("h2");
    categoryBox.classList.add("categoryBox");
    categoryHeader.classList.add("categoryHeader");
    categoryHeader.textContent = formatCategory(category);
    categoryBox.appendChild(categoryHeader);
    categoryBoxes.set(category, categoryBox);
    itemBoxes.appendChild(categoryBox);
  });

  products.forEach((product) => {
    categoryBoxes.get(product.category).appendChild(createProductCard(product));
  });

  categoryBoxes.forEach((categoryBox) => {
    if (categoryBox.childElementCount === 1) {
      categoryBox.classList.add("hidden");
    }
  });
}

// Defines keys to sort products
const sortKeys = {
  title: (p) => p.title,
  price: (p) => p.price,
  rating: (p) => p.rating,
  size: (p) => p.dimensions.width * p.dimensions.height * p.dimensions.depth,
};

// Sorts products based on the selected sort value
function sortProducts(products, sortValue) {
  const [key, direction] = sortValue.split("-");
  const getValue = sortKeys[key];
  return [...products].sort((a, b) => {
    const x = getValue(a);
    const y = getValue(b);
    const result = typeof x === "string" ? x.localeCompare(y) : x - y;
    return direction === "desc" ? -result : result;
  });
}

// Draws a product card for browse view
function createProductCard(product) {
  const productCard = document.createElement("div");
  const img = document.createElement("img");
  const productCardBody = document.createElement("div");
  const cardTitle = document.createElement("h3");
  const brand = document.createElement("p");
  const stars = createStars(product.rating);
  const priceRow = document.createElement("div");
  const price = document.createElement("p");
  const addButton = document.createElement("button");

  brand.classList.add("brand");
  priceRow.classList.add("priceRow");
  brand.textContent = product.brand ?? "";

  priceRow.appendChild(price);
  priceRow.appendChild(addButton);
  productCardBody.appendChild(cardTitle);
  productCardBody.appendChild(brand);
  productCardBody.appendChild(stars);
  productCardBody.appendChild(priceRow);

  img.src = product.images[0];
  img.alt = product.title;
  const cartIcon = document.createElement("img");
  cartIcon.src = "assets/cart_add.svg";
  cartIcon.alt = "";
  cartIcon.classList.add("icon");
  addButton.textContent = "Add to cart ";
  addButton.appendChild(cartIcon);

  addButton.addEventListener("click", (e) => {
    e.stopPropagation();
    cart.push(product);
    updateCartCount();
    showToast(`Added 1 item to your cart: ${product.title}`);
  });

  productCard.addEventListener("click", () => {
    showSingleProduct(product.id);
  });

  img.classList.add("productImage");
  productCard.classList.add("productCard");
  productCardBody.classList.add("productCardBody");
  addButton.classList.add("addButton");

  cardTitle.textContent = product.title;

  price.textContent = `$${product.price.toFixed(2)}`;

  productCard.appendChild(img);
  productCard.appendChild(productCardBody);
  return productCard;
}
// Initialized current product
let currentProduct = null;
// Initialized current image index for single product view
let currentImageIndex = 0;

// Shows the product image in single product view, with navigation
function showProductImage(step) {
  const images = currentProduct.images;
  currentImageIndex =
    (currentImageIndex + step + images.length) % images.length;
  const image = document.querySelector("#singleProductImage");
  image.src = images[currentImageIndex];
  image.alt = currentProduct.title;
  document.querySelector("#singleProductImageIndex").textContent =
    `${currentImageIndex + 1} / ${images.length}`;
}

// Adds the selected quantity of the current product to the cart
function addSingleProductToCart() {
  const input = document.querySelector("#singleProductQuantityInput");
  const quantity = Number(input.value);
  if (quantity < 0) {
    alert(
      `We are going to come to your house and steal ${Math.abs(quantity)} ${currentProduct.title}'s now`,
    );
    return;
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    return;
  }
  for (let i = 0; i < quantity; i++) {
    cart.push(currentProduct);
  }
  updateCartCount();
  input.value = 1;
  document.querySelector("#singleProductView").close();
  showToast(
    `Added ${quantity} ${quantity === 1 ? "item" : "items"} to your cart: ${currentProduct.title}`,
  );
}

// Shows toast
function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("showToast");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("showToast"), 3000);
}

// Adds or removes product in single product view
function changeSingleProductQuantity(step) {
  const input = document.querySelector("#singleProductQuantityInput");
  input.value = Math.max(1, (Number(input.value) || 1) + step);
}

// Fetches single product details and shows it in a modal
async function showSingleProduct(id) {
  let product;
  try {
    const response = await fetch(`https://dummyjson.com/products/${id}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    product = await response.json();
  } catch (error) {
    console.error(error);
    showToast("Couldn't load this product. Please try again later.");
    return;
  }
  currentProduct = product;
  currentImageIndex = 0;

  document.querySelector("#singleProductBreadcrumb").textContent =
    `Home > ${formatCategory(product.category)} > ${product.title}`;

  showProductImage(0);
  const singleImage = product.images.length <= 1;
  document
    .querySelector("#singleProductImageControls")
    .classList.toggle("hidden", singleImage);
  document
    .querySelector("#singleProductImageIndex")
    .classList.toggle("hidden", singleImage);

  document.querySelector("#singleProductTitle").textContent = product.title;
  document.querySelector("#singleProductBrand").textContent =
    product.brand ?? "";
  document.querySelector("#singleProductPrice").textContent =
    `$${product.price.toFixed(2)}`;

  const sku = document.querySelector("#singleProductSku");
  sku.innerHTML = "";
  sku.append(`SKU: ${product.sku}`);
  sku.appendChild(createStars(product.rating));

  const categories = document.querySelector("#singleProductCategories");
  categories.innerHTML = "";
  const category = formatCategory(product.category);
  const labels = product.tags
    .map(formatCategory)
    .filter((label) => label !== category);
  labels.forEach((label) => {
    const tagText = document.createElement("p");
    tagText.textContent = label;
    categories.appendChild(tagText);
  });

  document.querySelector("#singleProductDescription").textContent =
    product.description;
  document.querySelector("#singleProductQuantityInput").value = 1;
  document.querySelector("#singleProductAddButton").disabled =
    product.stock <= 0;
  fillSpecs(product);
  fillReviews(product);
  showProductTab("specs");

  document.querySelector("#singleProductView").showModal();
}

// Fills in information specs in single product view
function fillSpecs(product) {
  const { width, height, depth } = product.dimensions;
  document.querySelector("#specWeight").textContent = `${product.weight} kg`;
  document.querySelector("#specDimensions").textContent =
    `${width} W / ${height} H / ${depth} D cm`;
  document.querySelector("#specWarranty").textContent =
    product.warrantyInformation;
  document.querySelector("#specShipping").textContent =
    product.shippingInformation;
  document.querySelector("#specReturns").textContent = product.returnPolicy;
  document.querySelector("#specRating").textContent = `${product.rating} / 5`;
  const specStock = document.querySelector("#specStock");
  const inStock = product.stock > 0;
  specStock.textContent = inStock ? "In stock" : "Out of stock";
  specStock.classList.toggle("outOfStock", !inStock);
}

// Fills in reviews in single product view
function fillReviews(product) {
  document.querySelector("#reviewsTab").textContent =
    `Reviews (${product.reviews.length})`;

  const reviewList = document.querySelector("#reviewList");
  reviewList.innerHTML = "";
  product.reviews.forEach((review) => {
    const item = document.createElement("li");
    const author = document.createElement("div");
    const name = document.createElement("span");
    const date = document.createElement("span");
    const body = document.createElement("div");
    const comment = document.createElement("p");

    item.classList.add("review");
    author.classList.add("reviewAuthor");
    name.classList.add("reviewName");
    date.classList.add("reviewDate");
    body.classList.add("reviewBody");
    comment.classList.add("reviewComment");

    name.textContent = review.reviewerName;
    date.textContent = new Date(review.date).toLocaleDateString("en-CA", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    comment.textContent = review.comment;

    author.appendChild(name);
    author.appendChild(date);
    body.appendChild(createStars(review.rating));
    body.appendChild(comment);
    item.appendChild(author);
    item.appendChild(body);
    reviewList.appendChild(item);
  });
}

// Function for rendering bottom hald of single product view
// Has a toggle for reviews and specs
function showProductTab(tab) {
  const showSpecs = tab === "specs";
  const specsTab = document.querySelector("#specsTab");
  const reviewsTab = document.querySelector("#reviewsTab");

  specsTab.classList.toggle("activeTab", showSpecs);
  reviewsTab.classList.toggle("activeTab", !showSpecs);
  specsTab.setAttribute("aria-selected", showSpecs);
  reviewsTab.setAttribute("aria-selected", !showSpecs);

  document
    .querySelector("#singleProductSpecs")
    .classList.toggle("hidden", !showSpecs);
  document
    .querySelector("#singleProductReviews")
    .classList.toggle("hidden", showSpecs);
}

// Groups the cart items by product ID and counts their amounts
function groupCart() {
  const grouped = new Map();
  cart.forEach((item) => {
    if (grouped.has(item.id)) {
      grouped.get(item.id).quantity++;
    } else {
      grouped.set(item.id, { product: item, quantity: 1 });
    }
  });
  return grouped;
}

// Sets shipping rates based on assignment spec
const shippingRates = {
  standard: { canada: 10, american: 15, international: 20 },
  express: { canada: 25, american: 25, international: 30 },
  priority: { canada: 35, american: 50, international: 50 },
};

// Calculates and updates the order summary in the shopping cart view
function updateSummary() {
  const shippingType = document.querySelector("#shippingSelect").value;
  const country = document.querySelector("#countrySelect").value;

  const merchandise = cart.reduce((total, item) => total + item.price, 0);
  let shipping = shippingRates[shippingType][country];
  if (merchandise > 500 || cart.length === 0) {
    shipping = 0;
  }
  const tax = country === "canada" ? merchandise * 0.05 : 0;
  const total = merchandise + shipping + tax;

  document.querySelector("#summaryMerchandise").textContent =
    `$${merchandise.toFixed(2)}`;
  document.querySelector("#summaryShipping").textContent =
    `$${shipping.toFixed(2)}`;
  document.querySelector("#summaryTax").textContent = `$${tax.toFixed(2)}`;
  document.querySelector("#summaryTotal").textContent = `$${total.toFixed(2)}`;
  document.querySelector("#checkoutButton").disabled = cart.length === 0;
  document.querySelector("#shippingSelect").disabled = cart.length === 0;
  document.querySelector("#countrySelect").disabled = cart.length === 0;
}

// Checkout logic in cart view
function checkout() {
  cart = [];
  updateCartCount();
  homeView();
  showToast("Your order was placed successfully!");
}

// Renders the cart view
function cartView() {
  renderView("shoppingCartView");
  updateCartCount();
  const cartList = document.querySelector("#cartList");
  cartList.innerHTML = "";

  document.querySelector("#cartItemCount").textContent =
    cart.length === 1 ? "1 item" : `${cart.length} items`;
  document
    .querySelector("#emptyCart")
    .classList.toggle("hidden", cart.length > 0);
  document
    .querySelector("#cartHeader")
    .classList.toggle("hidden", cart.length === 0);

  updateSummary();

  const grouped = groupCart();

  grouped.forEach(({ product, quantity }) => {
    const row = document.createElement("div");
    const removeButton = document.createElement("button");
    const thumbnail = document.createElement("img");
    const info = document.createElement("div");
    const brand = document.createElement("span");
    const title = document.createElement("h3");
    const price = document.createElement("span");
    const qtyBox = document.createElement("div");
    const qty = document.createElement("span");
    const addButton = document.createElement("button");
    const subtotal = document.createElement("span");
    const removeAllButton = document.createElement("button");

    removeAllButton.textContent = "Remove";
    removeAllButton.classList.add("cartRemove");
    removeAllButton.addEventListener("click", () => {
      cart = cart.filter((item) => item.id !== product.id);
      cartView();
    });

    row.classList.add("cartRow");
    info.classList.add("cartInfo");
    brand.classList.add("cartBrand");
    price.classList.add("cartPrice", "alignRight");
    subtotal.classList.add("cartPrice", "alignRight");
    qtyBox.classList.add("qtyBox");
    qty.classList.add("qtyValue");
    removeButton.classList.add("qtyButton");
    addButton.classList.add("qtyButton");
    thumbnail.classList.add("thumbnail");

    removeButton.textContent = "−";
    removeButton.setAttribute(
      "aria-label",
      `Decrease quantity of ${product.title}`,
    );
    addButton.setAttribute(
      "aria-label",
      `Increase quantity of ${product.title}`,
    );
    removeButton.addEventListener("click", () => {
      cart.splice(
        cart.findLastIndex((item) => item.id === product.id),
        1,
      );
      cartView();
    });
    addButton.textContent = "+";
    addButton.addEventListener("click", () => {
      cart.push(product);
      cartView();
    });
    thumbnail.src = product.images[0];
    thumbnail.alt = product.title;
    title.textContent = product.title;
    brand.textContent = product.brand ?? "";
    price.textContent = `$${product.price.toFixed(2)}`;
    qty.textContent = quantity;
    subtotal.textContent = `$${(product.price * quantity).toFixed(2)}`;

    qtyBox.appendChild(removeButton);
    qtyBox.appendChild(qty);
    qtyBox.appendChild(addButton);

    if (product.brand) {
      info.appendChild(brand);
    }
    info.appendChild(title);
    info.appendChild(removeAllButton);

    row.appendChild(thumbnail);
    row.appendChild(info);
    row.appendChild(price);
    row.appendChild(qtyBox);
    row.appendChild(subtotal);
    cartList.appendChild(document.createElement("hr"));
    cartList.appendChild(row);
  });
  if (grouped.size > 0) {
    cartList.appendChild(document.createElement("hr"));
  }
}

// Function to open about page from nbavbar
function openAbout() {
  document.querySelector("#aboutDialog").showModal();
}

// Event listener for DOMContentLoaded to initialize the application
document.addEventListener("DOMContentLoaded", async () => {
  await loadProducts();
  updateCartCount();

  const homeButton = document.querySelector("#homeButton");
  const logoButton = document.querySelector("#logo");
  const browseButton = document.querySelector("#browseButton");
  const cartButton = document.querySelector("#cartButton");
  const aboutButton = document.querySelector("#aboutButton");

  homeButton.addEventListener("click", homeView);
  logoButton.addEventListener("click", homeView);
  browseButton.addEventListener("click", browseView);
  buildCategoryFilters();
  document.querySelectorAll(".accordionHeader").forEach((header) => {
    header.addEventListener("click", () => {
      const open = header.getAttribute("aria-expanded") === "true";
      header.setAttribute("aria-expanded", !open);
      document
        .querySelector(`#${header.getAttribute("aria-controls")}`)
        .classList.toggle("hidden", open);
    });
  });
  updateRatingDisplay();
  document.querySelector("#ratingSlider").addEventListener("input", () => {
    updateRatingDisplay();
    browseView();
  });
  const sidebarSearch = document.querySelector("#sidebarSearch");
  sidebarSearch.addEventListener("input", browseView);
  document.querySelector("#minPrice").addEventListener("input", browseView);
  document.querySelector("#maxPrice").addEventListener("input", browseView);
  document.querySelector("#sortSelect").addEventListener("change", browseView);
  document
    .querySelector("#clearAll")
    .addEventListener("click", clearAllFilters);
  cartButton.addEventListener("click", cartView);
  const aboutDialog = document.querySelector("#aboutDialog");
  const closeAbout = document.querySelector("#closeAbout");
  const cartDialog = document.querySelector("#cartPopup");

  cartButton.addEventListener("mouseenter", () => {
    if (cart.length > 0) {
      cartDialog.show();
      const cartPopupItems = document.querySelector("#cartPopupItems");
      cartPopupItems.innerHTML = "";
      groupCart().forEach(({ product: item, quantity }) => {
        const itemBox = document.createElement("div");
        itemBox.classList.add("popupItemBox");
        const thumbnail = document.createElement("img");
        const title = document.createElement("p");
        const count = document.createElement("p");
        thumbnail.src = item.images[0];
        title.textContent = item.title;
        count.textContent = `x${quantity}`;

        itemBox.appendChild(thumbnail);
        itemBox.appendChild(title);
        itemBox.appendChild(count);
        cartPopupItems.appendChild(itemBox);
      });
    }
  });
  cartButton.addEventListener("mouseleave", () => {
    cartDialog.close();
  });

  aboutButton.addEventListener("click", openAbout);
  closeAbout.addEventListener("click", () => aboutDialog.close());
  aboutDialog.addEventListener("click", (e) => {
    if (e.target === aboutDialog) {
      aboutDialog.close();
    }
  });
  document
    .querySelector("#singleProductImageNext")
    .addEventListener("click", () => showProductImage(1));
  document
    .querySelector("#singleProductImageBack")
    .addEventListener("click", () => showProductImage(-1));
  document
    .querySelector("#singleProductQuantityDown")
    .addEventListener("click", () => changeSingleProductQuantity(-1));
  document
    .querySelector("#singleProductQuantityUp")
    .addEventListener("click", () => changeSingleProductQuantity(1));
  // Digits only, plus a leading "-" so the negative-quantity joke still works
  const quantityInput = document.querySelector("#singleProductQuantityInput");
  quantityInput.addEventListener("input", () => {
    console.log(quantityInput.value);
    quantityInput.value = quantityInput.value.replace(/[^0-9.]/g, "");
    // Code was taken from https://stackoverflow.com/questions/4572194/regex-to-replace-everything-except-numbers-and-a-decimal-point
  });
  document
    .querySelector("#singleProductAddButton")
    .addEventListener("click", addSingleProductToCart);
  document
    .querySelector("#specsTab")
    .addEventListener("click", () => showProductTab("specs"));
  document
    .querySelector("#reviewsTab")
    .addEventListener("click", () => showProductTab("reviews"));
  const singleProductView = document.querySelector("#singleProductView");
  document
    .querySelector("#closeSingleProduct")
    .addEventListener("click", () => singleProductView.close());
  singleProductView.addEventListener("click", (e) => {
    if (e.target === singleProductView) {
      singleProductView.close();
    }
  });

  document
    .querySelector("#shippingSelect")
    .addEventListener("change", updateSummary);
  document
    .querySelector("#countrySelect")
    .addEventListener("change", updateSummary);
  document.querySelector("#checkoutButton").addEventListener("click", checkout);

  homeView();
});
