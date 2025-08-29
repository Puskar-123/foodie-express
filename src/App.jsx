import React, { useEffect, useMemo, useState } from "react";

// Demo data
const MENU = [
  { id: 1, name: "Margherita Pizza", price: 299, img: "https://images.unsplash.com/photo-1601924574639-63176f06b9aa?q=80&w=800&auto=format&fit=crop" },
  { id: 2, name: "Veg Burger", price: 149, img: "https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=800&auto=format&fit=crop" },
  { id: 3, name: "Paneer Tikka", price: 259, img: "https://images.unsplash.com/photo-1604909052743-88b3899e7e6b?q=80&w=800&auto=format&fit=crop" },
  { id: 4, name: "Masala Dosa", price: 179, img: "https://images.unsplash.com/photo-1625944529203-4b199ae6b71d?q=80&w=800&auto=format&fit=crop" },
  { id: 5, name: "Chicken Biryani", price: 329, img: "https://images.unsplash.com/photo-1604908554115-862dbe3f4c49?q=80&w=800&auto=format&fit=crop" },
  { id: 6, name: "Cold Coffee", price: 99, img: "https://images.unsplash.com/photo-1498804103079-a6351b050096?q=80&w=800&auto=format&fit=crop" },
];

const INR = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

// Local storage helpers (demo only)
const loadUsers = () => JSON.parse(localStorage.getItem("fe_users") || "[]");
const saveUsers = (arr) => localStorage.setItem("fe_users", JSON.stringify(arr));
const loadSession = () => JSON.parse(localStorage.getItem("fe_session") || "null");
const saveSession = (user) => localStorage.setItem("fe_session", JSON.stringify(user));

export default function App() {
  const [page, setPage] = useState("login"); // login | register | home | checkout | orders
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]); // [{id, qty}]
  const [search, setSearch] = useState("");
  const [tipPct, setTipPct] = useState(0);
  const [customTip, setCustomTip] = useState("");
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const u = loadSession();
    if (u) {
      setUser(u);
      setPage("home");
      const stored = JSON.parse(localStorage.getItem(`fe_orders_${u.email}`) || "[]");
      setOrders(stored);
    }
  }, []);

  const addToCart = (id) => setCart((prev) => {
    const found = prev.find((p) => p.id === id);
    return found ? prev.map((p) => (p.id === id ? { ...p, qty: p.qty + 1 } : p)) : [...prev, { id, qty: 1 }];
  });
  const decFromCart = (id) => setCart((prev) => prev.flatMap((p) => p.id !== id ? [p] : p.qty > 1 ? [{ ...p, qty: p.qty - 1 }] : []));
  const removeFromCart = (id) => setCart((prev) => prev.filter((p) => p.id !== id));
  const clearCart = () => setCart([]);

  const filteredMenu = useMemo(() => MENU.filter(m => m.name.toLowerCase().includes(search.toLowerCase())), [search]);

  const cartLines = useMemo(() => cart.map((c) => {
    const item = MENU.find((m) => m.id === c.id);
    const lineTotal = item.price * c.qty;
    return { ...item, qty: c.qty, lineTotal };
  }), [cart]);

  const subtotal = useMemo(() => cartLines.reduce((s, l) => s + l.lineTotal, 0), [cartLines]);
  const deliveryFee = subtotal > 500 ? 0 : 35;
  const tipAmount = useMemo(() => {
    const pct = tipPct === "custom" ? Number(customTip || 0) : Number(tipPct);
    return Math.round((subtotal * pct) / 100);
  }, [subtotal, tipPct, customTip]);
  const grandTotal = subtotal + deliveryFee + tipAmount;

  function placeOrder() {
    const order = {
      id: `ORD-${Date.now()}`,
      when: new Date().toLocaleString(),
      items: cartLines,
      tipPct: tipPct === "custom" ? Number(customTip || 0) : Number(tipPct),
      tipAmount,
      subtotal,
      deliveryFee,
      total: grandTotal,
    };
    const list = [order, ...orders];
    setOrders(list);
    if (user) localStorage.setItem(`fe_orders_${user.email}`, JSON.stringify(list));
    clearCart();
    setTipPct(0);
    setCustomTip("");
    setPage("orders");
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Header user={user} onLogout={() => { saveSession(null); setUser(null); setPage("login"); }} onGoHome={() => setPage(user ? "home" : "login")} cartCount={cart.reduce((s, i) => s + i.qty, 0)} onGoCheckout={() => setPage("checkout")} onGoOrders={() => setPage("orders")} />

      <main className="mx-auto max-w-6xl p-4 pb-28">
        {page === "login" && <Login onSwitch={() => setPage("register")} onLogin={(u) => { setUser(u); saveSession(u); setPage("home"); const stored = JSON.parse(localStorage.getItem(`fe_orders_${u.email}`) || "[]"); setOrders(stored); }} />}
        {page === "register" && <Register onSwitch={() => setPage("login")} onRegister={(u) => { setUser(u); saveSession(u); setPage("home"); }} />}
        {page === "home" && (
          <div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h1 className="text-2xl font-bold">Popular near you</h1>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dishes..." className="w-full rounded-xl border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:w-80"/>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMenu.map((m) => (
                <div key={m.id} className="rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
                  <img src={m.img} alt="" className="h-40 w-full rounded-t-2xl object-cover" />
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between"><h3 className="font-semibold">{m.name}</h3><span>{INR.format(m.price)}</span></div>
                    <button onClick={() => addToCart(m.id)} className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-white transition hover:bg-indigo-500">Add to cart</button>
                  </div>
                </div>
              ))}
            </div>

            {cart.length > 0 && (
              <div className="sticky bottom-4 mt-8 flex items-center justify-between rounded-2xl bg-white p-4 shadow-lg ring-1 ring-black/5">
                <div className="text-sm text-gray-600">{cart.reduce((s, i) => s + i.qty, 0)} item(s) • Subtotal {INR.format(subtotal)}</div>
                <div className="flex gap-2">
                  <button onClick={() => setPage("checkout")} className="rounded-xl bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500">Checkout</button>
                  <button onClick={clearCart} className="rounded-xl border border-gray-300 px-4 py-2 hover:bg-gray-50">Clear</button>
                </div>
              </div>
            )}
          </div>
        )}

        {page === "checkout" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                <h2 className="mb-3 text-lg font-semibold">Your cart</h2>
                {cartLines.length === 0 ? (
                  <p className="text-gray-600">Cart is empty. <button className="text-indigo-600 underline" onClick={() => setPage("home")}>Browse menu</button></p>
                ) : (
                  <ul className="divide-y">
                    {cartLines.map((l) => (
                      <li key={l.id} className="flex items-center justify-between py-3">
                        <div>
                          <div className="font-medium">{l.name}</div>
                          <div className="text-sm text-gray-600">{INR.format(l.price)} × {l.qty}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-2">
                            <button onClick={() => decFromCart(l.id)} className="rounded-lg border px-2 py-1">-</button>
                            <span>{l.qty}</span>
                            <button onClick={() => addToCart(l.id)} className="rounded-lg border px-2 py-1">+</button>
                          </div>
                          <div className="w-24 text-right font-semibold">{INR.format(l.lineTotal)}</div>
                          <button onClick={() => removeFromCart(l.id)} className="rounded-lg px-2 py-1 text-sm text-red-600 hover:bg-red-50">Remove</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                <h2 className="mb-3 text-lg font-semibold">Add a tip for your delivery partner</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {[0, 5, 10, 15].map((p) => (
                    <label key={p} className={`cursor-pointer rounded-xl border px-4 py-2 text-center ${tipPct === p ? "border-indigo-600 ring-2 ring-indigo-200" : "border-gray-300"}`}>
                      <input type="radio" name="tip" className="hidden" checked={tipPct === p} onChange={() => setTipPct(p)} />
                      {p}%
                    </label>
                  ))}
                  <label className={`col-span-2 sm:col-span-1 flex items-center gap-2 rounded-xl border px-3 py-2 ${tipPct === "custom" ? "border-indigo-600 ring-2 ring-indigo-200" : "border-gray-300"}`}>
                    <input type="radio" name="tip" className="hidden" checked={tipPct === "custom"} onChange={() => setTipPct("custom")} />
                    <span>Custom %</span>
                    <input type="number" min="0" max="100" value={customTip} onChange={(e) => { setCustomTip(e.target.value); setTipPct("custom"); }} className="ml-auto w-20 rounded-lg border border-gray-300 px-2 py-1" placeholder="0" />
                  </label>
                </div>
                <p className="mt-2 text-sm text-gray-600">Tip is optional and goes 100% to the delivery partner in this demo.</p>
              </section>
            </div>

            <aside className="space-y-4">
              <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                <h2 className="mb-3 text-lg font-semibold">Summary</h2>
                <div className="space-y-1 text-sm">
                  <Row label="Subtotal" value={INR.format(subtotal)} />
                  <Row label="Delivery" value={deliveryFee === 0 ? "Free" : INR.format(deliveryFee)} />
                  <Row label={`Tip (${tipPct === "custom" ? (customTip || 0) : tipPct}%)`} value={INR.format(tipAmount)} />
                  <div className="my-2 h-px bg-gray-200" />
                  <Row label={<span className="font-semibold">Total</span>} value={<span className="font-semibold">{INR.format(grandTotal)}</span>} />
                </div>
                <button disabled={cartLines.length === 0} onClick={placeOrder} className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60">Place order</button>
                <p className="mt-2 text-xs text-gray-500">Demo only • No payment collected</p>
              </div>

              <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                <h3 className="mb-1 font-semibold">Need help?</h3>
                <button onClick={() => setPage("orders")} className="text-indigo-600 underline">View your orders</button>
              </div>
            </aside>
          </div>
        )}

        {page === "orders" && (
          <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <h2 className="mb-3 text-lg font-semibold">Your orders</h2>
            {orders.length === 0 ? (
              <p className="text-gray-600">No orders yet.</p>
            ) : (
              <ul className="divide-y">
                {orders.map((o) => (
                  <li key={o.id} className="py-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{o.id}</div>
                        <div className="text-sm text-gray-600">{o.when} • {o.items.length} item(s)</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm">Tip: {o.tipPct}% ({INR.format(o.tipAmount)})</div>
                        <div className="font-semibold">Total {INR.format(o.total)}</div>
                      </div>
                    </div>
                    <ul className="mt-2 text-sm text-gray-700 list-disc pl-5">
                      {o.items.map((i) => (
                        <li key={i.id}>{i.name} × {i.qty} — {INR.format(i.lineTotal)}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      <Chatbot />

      <Footer />
    </div>
  );
}

function Header({ user, onLogout, onGoHome, cartCount, onGoCheckout, onGoOrders }) {
  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <button onClick={onGoHome} className="rounded-2xl bg-indigo-600 p-2 text-white shadow-sm">🍲</button>
          <span className="text-lg font-semibold">FoodieExpress</span>
        </div>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <button onClick={onGoOrders} className="rounded-xl border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50">Orders</button>
              <button onClick={onGoCheckout} className="rounded-xl border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50">Cart ({cartCount})</button>
              <span className="hidden sm:inline text-sm text-gray-600">Hi, {user.name.split(" ")[0]}</span>
              <button onClick={onLogout} className="rounded-xl bg-gray-900 px-3 py-1.5 text-sm text-white">Logout</button>
            </>
          ) : (
            <span className="text-sm text-gray-600">Welcome</span>
          )}
        </div>
      </div>
    </header>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between"><div>{label}</div><div>{value}</div></div>
  );
}

function Footer() {
  return (
    <footer className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between p-3 text-xs text-gray-600">
        <span>© {new Date().getFullYear()} FoodieExpress (demo)</span>
        <a className="underline" href="#" onClick={(e) => e.preventDefault()}>Privacy</a>
      </div>
    </footer>
  );
}

function Login({ onSwitch, onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleLogin(e) {
    e.preventDefault();
    setError("");
    const users = loadUsers();
    const u = users.find((x) => x.email === email && x.password === password);
    if (!u) return setError("Invalid credentials");
    onLogin(u);
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-4 text-2xl font-bold">Login</h1>
      <form onSubmit={handleLogin} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <Input label="Email" type="email" value={email} onChange={setEmail} required />
        <Input label="Password" type="password" value={password} onChange={setPassword} required />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500">Sign in</button>
        <p className="text-center text-sm text-gray-600">No account? <button type="button" onClick={onSwitch} className="text-indigo-600 underline">Register</button></p>
      </form>
    </div>
  );
}

function Register({ onSwitch, onRegister }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  function handleRegister(e) {
    e.preventDefault();
    setError("");
    if (password.length < 6) return setError("Password must be at least 6 characters");
    if (password !== confirm) return setError("Passwords do not match");
    const users = loadUsers();
    if (users.some((u) => u.email === email)) return setError("Email already registered");
    const newUser = { name, email, password };
    saveUsers([newUser, ...users]);
    onRegister(newUser);
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-4 text-2xl font-bold">Create account</h1>
      <form onSubmit={handleRegister} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <Input label="Full name" value={name} onChange={setName} required />
        <Input label="Email" type="email" value={email} onChange={setEmail} required />
        <Input label="Password" type="password" value={password} onChange={setPassword} required />
        <Input label="Confirm password" type="password" value={confirm} onChange={setConfirm} required />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500">Register</button>
        <p className="text-center text-sm text-gray-600">Already have an account? <button type="button" onClick={onSwitch} className="text-indigo-600 underline">Login</button></p>
      </form>
      <p className="mt-3 text-xs text-gray-500">Demo app: accounts are saved in your browser storage. Do not use a real password.</p>
    </div>
  );
}

function Input({ label, value, onChange, type = "text", required }) {
  return (
    <label className="block">
      <div className="mb-1 text-sm text-gray-700">{label}</div>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required}
        className="w-full rounded-xl border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
    </label>
  );
}

function Chatbot() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([{ from: "bot", text: "Hi! I\'m FoBo 🤖. Ask about delivery time, payment, or tipping." }]);
  const [text, setText] = useState("");

  function reply(userText) {
    const t = userText.toLowerCase();
    let ans = "Sorry, I\'m just a demo bot. Try asking: delivery time, tip policy, payment methods, or support.";
    if (/(hi|hello|hey)/.test(t)) ans = "Hello! How can I help today?";
    if (t.includes("delivery")) ans = "Most orders arrive in 30–45 minutes, depending on distance and kitchen load.";
    if (t.includes("tip")) ans = "Tips are optional. You can choose 0%, 5%, 10%, 15% or a custom % at checkout. 100% goes to the partner in this demo.";
    if (t.includes("payment") || t.includes("pay")) ans = "This is a demo—no real payments. In production, you could integrate Razorpay/Stripe/UPI.";
    if (t.includes("support") || t.includes("help")) ans = "You can view your orders in the Orders tab or contact support@example.com (demo).";
    return ans;
  }

  function send() {
    if (!text.trim()) return;
    const userMsg = { from: "you", text };
    const botMsg = { from: "bot", text: reply(text) };
    setMsgs((m) => [...m, userMsg, botMsg]);
    setText("");
  }

  return (
    <div className="fixed bottom-20 right-4 z-40">
      {open && (
        <div className="mb-3 w-80 rounded-2xl border border-gray-200 bg-white shadow-xl">
          <div className="flex items-center justify-between rounded-t-2xl bg-gray-900 p-3 text-white">
            <span className="font-semibold">Chat with FoBo</span>
            <button onClick={() => setOpen(false)} className="rounded-lg bg-white/10 px-2 py-1 text-xs">Close</button>
          </div>
          <div className="max-h-96 space-y-2 overflow-y-auto p-3">
            {msgs.map((m, i) => (
              <div key={i} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${m.from === "bot" ? "bg-gray-100" : "ml-auto bg-indigo-600 text-white"}`}>{m.text}</div>
            ))}
          </div>
          <div className="flex gap-2 border-t p-2">
            <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Type a message" className="flex-1 rounded-xl border border-gray-300 px-3 py-2" />
            <button onClick={send} className="rounded-xl bg-indigo-600 px-3 py-2 text-white">Send</button>
          </div>
        </div>
      )}
      <button onClick={() => setOpen((v) => !v)} className="rounded-full bg-indigo-600 p-4 text-white shadow-lg transition hover:scale-105">💬</button>
    </div>
  );
}
