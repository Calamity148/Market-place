// Sample Products Data
let products = []

// Application State
let currentUser = null
let cart = []
let orders = []
let currentCategory = "all"
let currentPage = "home"

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
  initializeData()
  setupEventListeners()
  checkAuthState()
  displayProducts()
  updateCartCount()
})

// Initialize localStorage data
function initializeData() {
  // Initialize products if not exists
  if (!localStorage.getItem("products")) {
    initializeSampleData()
  }

  // Load data from localStorage
  products = JSON.parse(localStorage.getItem("products")) || []
  cart = JSON.parse(localStorage.getItem("cart")) || []
  orders = JSON.parse(localStorage.getItem("orders")) || []

  console.log("[v0] Initialized data:", { products: products.length, cart: cart.length, orders: orders.length })
}

// Setup Event Listeners
function setupEventListeners() {
  // Navigation
  document.getElementById("loginBtn").addEventListener("click", () => showModal("authModal"))
  document.getElementById("registerBtn").addEventListener("click", () => {
    showModal("authModal")
    showRegisterForm()
  })
  document.getElementById("cartBtn").addEventListener("click", () => showPage("cart"))
  document.getElementById("profileBtn").addEventListener("click", () => showPage("profile"))
  document.getElementById("logoutBtn").addEventListener("click", logout)

  // Search
  document.getElementById("searchBtn").addEventListener("click", performSearch)
  document.getElementById("searchInput").addEventListener("keypress", (e) => {
    if (e.key === "Enter") performSearch()
  })

  // Category buttons
  document.querySelectorAll(".category-btn").forEach((btn) => {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".category-btn").forEach((b) => b.classList.remove("active"))
      this.classList.add("active")
      currentCategory = this.dataset.category
      displayProducts()
    })
  })

  // Auth forms
  document.getElementById("loginSubmit").addEventListener("click", handleLogin)
  document.getElementById("registerSubmit").addEventListener("click", handleRegister)
  document.getElementById("showRegister").addEventListener("click", showRegisterForm)
  document.getElementById("showLogin").addEventListener("click", showLoginForm)

  // Modal close buttons
  document.querySelectorAll(".close").forEach((closeBtn) => {
    closeBtn.addEventListener("click", function () {
      this.closest(".modal").style.display = "none"
    })
  })

  // Profile tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", function () {
      const tabName = this.dataset.tab
      showProfileTab(tabName)
    })
  })

  // Add product button
  document.getElementById("addProductBtn").addEventListener("click", () => showAddProductModal())

  // Product form
  document.getElementById("productForm").addEventListener("submit", handleProductSubmit)

  // Checkout
  document.getElementById("checkoutBtn").addEventListener("click", () => showPage("checkout"))
  document.getElementById("placeOrderBtn").addEventListener("click", handlePlaceOrder)

  console.log("[v0] Event listeners setup complete")
}

// Authentication Functions
function checkAuthState() {
  const user = localStorage.getItem("currentUser")
  if (user) {
    currentUser = JSON.parse(user)
    updateAuthUI(true)
  }
}

function updateAuthUI(isLoggedIn) {
  const loginBtn = document.getElementById("loginBtn")
  const registerBtn = document.getElementById("registerBtn")
  const profileBtn = document.getElementById("profileBtn")
  const logoutBtn = document.getElementById("logoutBtn")

  if (isLoggedIn) {
    loginBtn.style.display = "none"
    registerBtn.style.display = "none"
    profileBtn.style.display = "inline-block"
    logoutBtn.style.display = "inline-block"
  } else {
    loginBtn.style.display = "inline-block"
    registerBtn.style.display = "inline-block"
    profileBtn.style.display = "none"
    logoutBtn.style.display = "none"
  }
}

function handleLogin() {
  const email = document.getElementById("loginEmail").value
  const password = document.getElementById("loginPassword").value

  if (!email || !password) {
    alert("Please fill in all fields")
    return
  }

  const users = JSON.parse(localStorage.getItem("users")) || []
  const user = users.find((u) => u.email === email && u.password === password)

  if (user) {
    currentUser = user
    localStorage.setItem("currentUser", JSON.stringify(user))
    updateAuthUI(true)
    hideModal("authModal")
    showPage("home")
    console.log("[v0] User logged in:", user.email)
  } else {
    alert("Invalid email or password")
  }
}

function handleRegister() {
  const name = document.getElementById("registerName").value
  const email = document.getElementById("registerEmail").value
  const password = document.getElementById("registerPassword").value
  const phone = document.getElementById("registerPhone").value

  if (!name || !email || !password || !phone) {
    alert("Please fill in all fields")
    return
  }

  const users = JSON.parse(localStorage.getItem("users")) || []

  if (users.find((u) => u.email === email)) {
    alert("Email already exists")
    return
  }

  const newUser = {
    id: Date.now(),
    name,
    email,
    password,
    phone,
    joinDate: new Date().toISOString(),
  }

  users.push(newUser)
  localStorage.setItem("users", JSON.stringify(users))

  currentUser = newUser
  localStorage.setItem("currentUser", JSON.stringify(newUser))
  updateAuthUI(true)
  hideModal("authModal")
  showPage("home")
  console.log("[v0] User registered:", newUser.email)
}

function logout() {
  currentUser = null
  localStorage.removeItem("currentUser")
  updateAuthUI(false)
  showPage("home")
  console.log("[v0] User logged out")
}

// Product Display Functions
function displayProducts() {
  const productGrid = document.getElementById("productGrid")
  let filteredProducts = products

  if (currentCategory !== "all") {
    filteredProducts = products.filter((p) => p.category === currentCategory)
  }

  productGrid.innerHTML = filteredProducts
    .map(
      (product) => `
        <div class="product-card">
            <img src="${product.image}" alt="${product.title}" class="product-image">
            <div class="product-info">
                <div class="product-title">${product.title}</div>
                <div class="product-category">${product.category}</div>
                <div class="product-price">GHS ${product.price.toLocaleString()}</div>
                <div class="product-description">${product.description}</div>
                <div class="product-actions">
                    <button class="btn primary" onclick="addToCart(${product.id})">Add to Cart</button>
                    ${
                      currentUser && currentUser.email === product.seller
                        ? `<button class="btn outline" onclick="editProduct(${product.id})">Edit</button>
                         <button class="btn secondary" onclick="deleteProduct(${product.id})">Delete</button>`
                        : ""
                    }
                </div>
            </div>
        </div>
    `,
    )
    .join("")

  console.log("[v0] Displayed products:", filteredProducts.length)
}

// Cart Functions
function addToCart(productId) {
  if (!currentUser) {
    alert("Please login to add items to cart")
    return
  }

  const product = products.find((p) => p.id === productId)
  const existingItem = cart.find((item) => item.productId === productId)

  if (existingItem) {
    existingItem.quantity += 1
  } else {
    cart.push({
      productId: productId,
      quantity: 1,
      product: product,
    })
  }

  localStorage.setItem("cart", JSON.stringify(cart))
  updateCartCount()
  console.log("[v0] Added to cart:", product.title)
}

function removeFromCart(productId) {
  cart = cart.filter((item) => item.productId !== productId)
  localStorage.setItem("cart", JSON.stringify(cart))
  updateCartCount()
  displayCart()
}

function updateCartCount() {
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)
  document.getElementById("cartCount").textContent = cartCount
}

function displayCart() {
  const cartItems = document.getElementById("cartItems")
  const cartTotal = document.getElementById("cartTotal")

  if (cart.length === 0) {
    cartItems.innerHTML = "<p>Your cart is empty</p>"
    cartTotal.textContent = "0"
    return
  }

  let total = 0
  cartItems.innerHTML = cart
    .map((item) => {
      const itemTotal = item.product.price * item.quantity
      total += itemTotal

      return `
            <div class="cart-item">
                <img src="${item.product.image}" alt="${item.product.title}" class="cart-item-image">
                <div class="cart-item-info">
                    <div class="cart-item-title">${item.product.title}</div>
                    <div class="cart-item-price">GHS ${item.product.price.toLocaleString()} x ${item.quantity}</div>
                </div>
                <button class="btn secondary" onclick="removeFromCart(${item.productId})">Remove</button>
            </div>
        `
    })
    .join("")

  cartTotal.textContent = total.toLocaleString()
}

// Utility Functions
function showModal(modalId) {
  document.getElementById(modalId).style.display = "block"
}

function hideModal(modalId) {
  document.getElementById(modalId).style.display = "none"
}

function showPage(pageName) {
  // Hide all pages
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active")
  })

  // Show selected page
  const pageMap = {
    home: "homePage",
    cart: "cartPage",
    profile: "profilePage",
    checkout: "checkoutPage",
  }

  const pageId = pageMap[pageName]
  if (pageId) {
    document.getElementById(pageId).classList.add("active")
    currentPage = pageName

    // Load page-specific content
    if (pageName === "cart") {
      displayCart()
    } else if (pageName === "profile") {
      loadProfileData()
    } else if (pageName === "checkout") {
      displayCheckout()
    }
  }
}

function showLoginForm() {
  document.getElementById("loginForm").style.display = "block"
  document.getElementById("registerForm").style.display = "none"
}

function showRegisterForm() {
  document.getElementById("loginForm").style.display = "none"
  document.getElementById("registerForm").style.display = "block"
}

function performSearch() {
  const searchTerm = document.getElementById("searchInput").value.toLowerCase()
  const productGrid = document.getElementById("productGrid")

  let filteredProducts = products.filter(
    (product) =>
      product.title.toLowerCase().includes(searchTerm) ||
      product.description.toLowerCase().includes(searchTerm) ||
      product.category.toLowerCase().includes(searchTerm),
  )

  if (currentCategory !== "all") {
    filteredProducts = filteredProducts.filter((p) => p.category === currentCategory)
  }

  productGrid.innerHTML = filteredProducts
    .map(
      (product) => `
        <div class="product-card">
            <img src="${product.image}" alt="${product.title}" class="product-image">
            <div class="product-info">
                <div class="product-title">${product.title}</div>
                <div class="product-category">${product.category}</div>
                <div class="product-price">GHS ${product.price.toLocaleString()}</div>
                <div class="product-description">${product.description}</div>
                <div class="product-actions">
                    <button class="btn primary" onclick="addToCart(${product.id})">Add to Cart</button>
                    ${
                      currentUser && currentUser.email === product.seller
                        ? `<button class="btn outline" onclick="editProduct(${product.id})">Edit</button>
                         <button class="btn secondary" onclick="deleteProduct(${product.id})">Delete</button>`
                        : ""
                    }
                </div>
            </div>
        </div>
    `,
    )
    .join("")

  console.log("[v0] Search performed:", searchTerm, "Results:", filteredProducts.length)
}

// Profile Functions
function showProfileTab(tabName) {
  // Update tab buttons
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.remove("active")
  })
  document.querySelector(`[data-tab="${tabName}"]`).classList.add("active")

  // Update tab content
  document.querySelectorAll(".tab-content").forEach((content) => {
    content.classList.remove("active")
  })

  const contentMap = {
    details: "profileDetails",
    listings: "profileListings",
    orders: "profileOrders",
  }

  document.getElementById(contentMap[tabName]).classList.add("active")

  if (tabName === "listings") {
    loadUserListings()
  } else if (tabName === "orders") {
    loadOrderHistory()
  }
}

function loadProfileData() {
  if (!currentUser) return

  const userInfo = document.getElementById("userInfo")
  userInfo.innerHTML = `
        <p><strong>Name:</strong> ${currentUser.name}</p>
        <p><strong>Email:</strong> ${currentUser.email}</p>
        <p><strong>Phone:</strong> ${currentUser.phone}</p>
        <p><strong>Member since:</strong> ${new Date(currentUser.joinDate).toLocaleDateString()}</p>
    `
}

function loadUserListings() {
  if (!currentUser) return

  const userListings = document.getElementById("userListings")
  const userProducts = products.filter((p) => p.seller === currentUser.email)

  if (userProducts.length === 0) {
    userListings.innerHTML = "<p>You have no listings yet.</p>"
    return
  }

  userListings.innerHTML = userProducts
    .map(
      (product) => `
        <div class="product-card">
            <img src="${product.image}" alt="${product.title}" class="product-image">
            <div class="product-info">
                <div class="product-title">${product.title}</div>
                <div class="product-category">${product.category}</div>
                <div class="product-price">GHS ${product.price.toLocaleString()}</div>
                <div class="product-description">${product.description}</div>
                <div class="product-actions">
                    <button class="btn outline" onclick="editProduct(${product.id})">Edit</button>
                    <button class="btn secondary" onclick="deleteProduct(${product.id})">Delete</button>
                </div>
            </div>
        </div>
    `,
    )
    .join("")
}

function loadOrderHistory() {
  if (!currentUser) return

  const orderHistory = document.getElementById("orderHistory")
  const userOrders = orders.filter((o) => o.userId === currentUser.id)

  if (userOrders.length === 0) {
    orderHistory.innerHTML = "<p>No orders yet.</p>"
    return
  }

  orderHistory.innerHTML = userOrders
    .map(
      (order) => `
        <div class="order-item">
            <h4>Order #${order.id}</h4>
            <p>Date: ${new Date(order.date).toLocaleDateString()}</p>
            <p>Total: GHS ${order.total.toLocaleString()}</p>
            <p>Status: ${order.status}</p>
        </div>
    `,
    )
    .join("")
}

// Product CRUD Functions
function showAddProductModal() {
  if (!currentUser) {
    alert("Please login to add products")
    return
  }

  document.getElementById("productModalTitle").textContent = "Add New Product"
  document.getElementById("productForm").reset()
  document.getElementById("productId").value = ""
  showModal("productModal")
}

function editProduct(productId) {
  const product = products.find((p) => p.id === productId)
  if (!product || product.seller !== currentUser.email) return

  document.getElementById("productModalTitle").textContent = "Edit Product"
  document.getElementById("productId").value = product.id
  document.getElementById("productName").value = product.title
  document.getElementById("productCategory").value = product.category
  document.getElementById("productPrice").value = product.price
  document.getElementById("productDescription").value = product.description
  document.getElementById("productImage").value = product.image

  showModal("productModal")
}

function deleteProduct(productId) {
  const product = products.find((p) => p.id === productId)
  if (!product || product.seller !== currentUser.email) return

  if (confirm("Are you sure you want to delete this product?")) {
    products = products.filter((p) => p.id !== productId)
    localStorage.setItem("products", JSON.stringify(products))
    displayProducts()
    loadUserListings()
    console.log("[v0] Product deleted:", product.title)
  }
}

function handleProductSubmit(e) {
  e.preventDefault()

  const productId = document.getElementById("productId").value
  const title = document.getElementById("productName").value
  const category = document.getElementById("productCategory").value
  const price = Number.parseFloat(document.getElementById("productPrice").value)
  const description = document.getElementById("productDescription").value
  const image = document.getElementById("productImage").value

  if (productId) {
    // Edit existing product
    const productIndex = products.findIndex((p) => p.id == productId)
    if (productIndex !== -1) {
      products[productIndex] = {
        ...products[productIndex],
        title,
        category,
        price,
        description,
        image,
      }
    }
  } else {
    // Add new product
    const newProduct = {
      id: Date.now(),
      title,
      category,
      price,
      description,
      image,
      seller: currentUser.email,
      sellerId: currentUser.id,
      sellerName: currentUser.name,
      dateAdded: new Date().toISOString(),
      condition: "new",
      location: "Unknown",
      views: 0,
      isActive: true,
    }
    products.push(newProduct)
  }

  localStorage.setItem("products", JSON.stringify(products))
  hideModal("productModal")
  displayProducts()
  loadUserListings()
  console.log("[v0] Product saved:", title)
}

// Checkout Functions
function displayCheckout() {
  const checkoutItems = document.getElementById("checkoutItems")
  const checkoutTotal = document.getElementById("checkoutTotal")

  if (cart.length === 0) {
    checkoutItems.innerHTML = "<p>No items in cart</p>"
    checkoutTotal.textContent = "0"
    return
  }

  let total = 0
  checkoutItems.innerHTML = cart
    .map((item) => {
      const itemTotal = item.product.price * item.quantity
      total += itemTotal

      return `
            <div class="checkout-item">
                <span>${item.product.title} x ${item.quantity}</span>
                <span>GHS ${itemTotal.toLocaleString()}</span>
            </div>
        `
    })
    .join("")

  checkoutTotal.textContent = total.toLocaleString()
}

function handlePlaceOrder() {
  if (!currentUser) {
    alert("Please login to place an order")
    return
  }

  if (cart.length === 0) {
    alert("Your cart is empty")
    return
  }

  const shippingName = document.getElementById("shippingName").value
  const shippingAddress = document.getElementById("shippingAddress").value
  const shippingCity = document.getElementById("shippingCity").value
  const shippingPhone = document.getElementById("shippingPhone").value
  const paymentMethod = document.getElementById("paymentMethod").value

  if (!shippingName || !shippingAddress || !shippingCity || !shippingPhone || !paymentMethod) {
    alert("Please fill in all fields")
    return
  }

  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0)

  const order = {
    id: Date.now(),
    userId: currentUser.id,
    items: [...cart],
    total: total,
    shipping: {
      name: shippingName,
      address: shippingAddress,
      city: shippingCity,
      phone: shippingPhone,
    },
    paymentMethod: paymentMethod,
    status: "Processing",
    date: new Date().toISOString(),
  }

  orders.push(order)
  localStorage.setItem("orders", JSON.stringify(orders))

  // Clear cart
  cart = []
  localStorage.setItem("cart", JSON.stringify(cart))
  updateCartCount()

  alert("Order placed successfully!")
  showPage("profile")
  showProfileTab("orders")
  console.log("[v0] Order placed:", order.id)
}

function initializeSampleData() {
    if (products.length === 0) {
      products = [
        {
          id: 1,
          title: "iPhone 12 Pro",
          category: "Phones",
          price: 4500,
          description: "128GB, Excellent condition, comes with charger and original box.",
          image: "item1.png", // ✅ fixed
          seller: "admin",
          sellerId: 1,
          sellerName: "GhanaMarket Admin",
          dateAdded: new Date().toISOString(),
          condition: "like-new",
          location: "Accra, Greater Accra",
          views: 45,
          isActive: true,
        },
        {
          id: 2,
          title: "HP Pavilion Laptop",
          category: "Laptops",
          price: 3200,
          description: "Core i7, 16GB RAM, 512GB SSD, very neat condition. Perfect for work and gaming.",
          image: "item2.png", // ✅ fixed
          seller: "admin",
          sellerId: 1,
          sellerName: "GhanaMarket Admin",
          dateAdded: new Date().toISOString(),
          condition: "good",
          location: "Kumasi, Ashanti",
          views: 32,
          isActive: true,
        },
        {
          id: 3,
          title: "Samsung Galaxy Buds",
          category: "Accessories",
          price: 700,
          description: "Wireless earbuds, noise cancelling, brand new in box with warranty.",
          image: "images/item3.png", // ✅ fixed
          seller: "admin",
          sellerId: 1,
          sellerName: "GhanaMarket Admin",
          dateAdded: new Date().toISOString(),
          condition: "new",
          location: "Tema, Greater Accra",
          views: 28,
          isActive: true,
        },
        {
          id: 4,
          title: "Samsung 4K Smart TV",
          category: "Home",
          price: 2800,
          description: "55-inch 4K Smart TV with HDR, excellent picture quality and smart features.",
          image: "item4.png", // ✅ fixed
          seller: "admin",
          sellerId: 1,
          sellerName: "GhanaMarket Admin",
          dateAdded: new Date().toISOString(),
          condition: "like-new",
          location: "Takoradi, Western",
          views: 67,
          isActive: true,
        },
        {
          id: 5,
          title: "Toyota Camry 2020",
          category: "Vehicles",
          price: 65000,
          description: "Automatic transmission, 2.5L engine, very good condition with full service history.",
          image: "item5.png", // ✅ fixed
          seller: "admin",
          sellerId: 1,
          sellerName: "GhanaMarket Admin",
          dateAdded: new Date().toISOString(),
          condition: "good",
          location: "Accra, Greater Accra",
          views: 89,
          isActive: true,
        },
        {
          id: 6,
          title: "Stylish Handbag",
          category: "Fashion",
          price: 180,
          description: "Premium leather handbag, available in black and brown colors. Perfect for any occasion.",
          image: "item6.png", // ✅ fixed
          seller: "admin",
          sellerId: 1,
          sellerName: "GhanaMarket Admin",
          dateAdded: new Date().toISOString(),
          condition: "new",
          location: "Cape Coast, Central",
          views: 23,
          isActive: true,
        },
      ]
      saveToLocalStorage()
    }
  }
  

function saveToLocalStorage() {
  localStorage.setItem("products", JSON.stringify(products))
}
