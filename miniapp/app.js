(() => {
"use strict";
const tg=window.Telegram?.WebApp;
tg?.ready(); tg?.expand(); tg?.setHeaderColor?.("#171717"); tg?.setBackgroundColor?.("#171717");
const items=window.FLOWLAE_PRODUCTS||[], el=id=>document.getElementById(id);
let tab="catalog",cat="all",search="";
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
let favorites=load("flowlae_favorites",[]),cart=load("flowlae_cart",[]);
const save=()=>{try{localStorage.setItem("flowlae_favorites",JSON.stringify(favorites));localStorage.setItem("flowlae_cart",JSON.stringify(cart))}catch{}};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const rub=v=>Number(v||0).toLocaleString("ru-RU")+" ₽", total=()=>cart.reduce((s,x)=>s+Number(x.price||0)*Number(x.quantity||1),0);
const sizes=p=>p.cat==="clothes"?["S","M","L","XL","2XL"]:p.cat==="shoes"?Array.from({length:11},(_,i)=>String(36+i)):(p.sizes?.length?p.sizes:["Размер уточнить"]);
function closeModal(){el("modal").classList.add("hidden")}
function render(){
 el("cartCount").textContent=cart.reduce((s,x)=>s+Number(x.quantity||0),0)||"";
 document.querySelector(".intro").classList.toggle("hidden",["cart","profile","bonuses"].includes(tab));
 el("chips").classList.toggle("hidden",tab!=="catalog"&&tab!=="favorites");
 if(tab==="catalog"||tab==="favorites"){
  const list=items.filter(p=>(cat==="all"||p.cat===cat)&&p.title.toLowerCase().includes(search.toLowerCase())&&(tab!=="favorites"||favorites.includes(p.id)));
  el("content").innerHTML=list.length?'<div class="grid">'+list.map(p=>'<article class="card"><div class="visual">'+(p.image?'<img class="product-photo" src="'+esc(p.image)+'" alt="'+esc(p.title)+'" loading="lazy">':'<span class="symbol">'+esc(p.symbol||"◈")+'</span>')+'<button class="heart" data-fav="'+p.id+'">'+(favorites.includes(p.id)?"♥":"♡")+'</button></div><div class="info"><h3>'+esc(p.title)+'</h3><p>'+esc(sizes(p).join(" · "))+'</p><div class="price">'+rub(p.price)+'</div><button class="pick" data-pick="'+p.id+'">Выбрать</button></div></article>').join("")+'</div>':'<div class="empty">Здесь пока пусто</div>';
 }else if(tab==="cart"){
  el("content").innerHTML=cart.length?'<div class="profilebox"><h2>Корзина</h2>'+cart.map((x,i)=>'<div class="cartline"><p><b>'+esc(x.title)+'</b><br>'+esc(x.size)+' · '+rub(x.price)+' × '+x.quantity+'</p><div><button data-dec="'+i+'">−</button> <button data-inc="'+i+'">+</button> <button data-remove="'+i+'">×</button></div></div>').join("")+'<h3>Итого: '+rub(total())+'</h3><button class="action" data-checkout>Оформить заказ</button></div>':'<div class="empty">Корзина пока пустая</div>';
 }else if(tab==="profile"){const u=tg?.initDataUnsafe?.user;el("content").innerHTML='<div class="profilebox"><h2>Профиль</h2><p>'+esc((u?.first_name||"Покупатель")+" "+(u?.last_name||""))+'</p><p class="muted">История заказов появится после подключения backend.</p></div>';
 }else el("content").innerHTML='<div class="profilebox"><h2>Бонусы FLOWLAE</h2><p>Бонусная программа будет подключена вместе с личным кабинетом.</p><h3>0 баллов</h3></div>';
 document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));\n const checkoutButton=document.querySelector("[data-checkout]");if(checkoutButton)checkoutButton.onclick=checkout;\n save();
}
function openProduct(id){
 const p=items.find(x=>x.id===id);if(!p)return;const options=sizes(p);let selected=options[0];
 el("modalContent").innerHTML='<h2>'+esc(p.title)+'</h2><p>'+rub(p.price)+'</p><p>Выберите размер / вариант</p><div class="option">'+options.map((s,i)=>'<button data-size="'+i+'" class="'+(!i?'selected':'')+'">'+esc(s)+'</button>').join("")+'</div><button class="action" id="addToCart">Добавить в корзину</button>';
 document.querySelectorAll("[data-size]").forEach(b=>b.onclick=()=>{selected=options[Number(b.dataset.size)];document.querySelectorAll("[data-size]").forEach(x=>x.classList.remove("selected"));b.classList.add("selected")});
 el("addToCart").onclick=()=>{const found=cart.find(x=>x.id===p.id&&x.size===selected);if(found)found.quantity++;else cart.push({...p,size:selected,quantity:1});save();closeModal();render();tg?.HapticFeedback?.notificationOccurred?.("success")};
 el("modal").classList.remove("hidden");
}
function checkout(){
 if(!cart.length){tg?.showAlert?.("Корзина пуста");return}
 const clothes=cart.some(x=>x.cat==="clothes"),shoes=cart.some(x=>x.cat==="shoes");
 el("modalContent").innerHTML='<h2>Оформление заявки</h2><input class="field" id="orderName" placeholder="Ваше имя"><input class="field" id="orderContact" placeholder="Telegram или телефон">'+(clothes?'<p>Для подбора одежды</p><input class="field" id="orderHeight" type="number" placeholder="Рост, см" min="100" max="230"><input class="field" id="orderWeight" type="number" placeholder="Вес, кг" min="30" max="250">':'')+(shoes?'<p>Для подбора обуви</p><input class="field" id="orderInsole" type="number" placeholder="Длина стельки, см" min="15" max="40" step="0.1">':'')+'<input class="field" id="orderAddress" placeholder="Адрес доставки (необязательно)"><textarea class="field" id="orderNote" placeholder="Комментарий"></textarea><p class="muted">Менеджер свяжется с вами для уточнения заказа.</p><button class="action" id="submitOrder">Отправить заявку</button>';
 el("modal").classList.remove("hidden");
 el("submitOrder").onclick=()=>{
  const name=el("orderName").value.trim(),contact=el("orderContact").value.trim(),height=el("orderHeight")?.value.trim()||"",weight=el("orderWeight")?.value.trim()||"",insole=el("orderInsole")?.value.trim()||"";
  if(!name||contact.length<3){tg?.showAlert?.("Укажите имя и контакт");return}
  if(clothes&&(!height||!weight)){tg?.showAlert?.("Укажите рост и вес");return}
  if(shoes&&!insole){tg?.showAlert?.("Укажите длину стельки");return}
  if(!tg||typeof tg.sendData!=="function"||!tg.initData){tg?.showAlert?.("Запустите магазин через кнопку Telegram-бота /start");return}
  const payload={type:"order_request",name,contact,address:el("orderAddress").value.trim(),note:el("orderNote").value.trim(),height,weight,insole,cart:cart.map(x=>({id:x.id,title:x.title,price:Number(x.price),size:x.size,quantity:Number(x.quantity)})),total:total()};
  try{tg.sendData(JSON.stringify(payload));cart=[];save();render();closeModal();tg?.HapticFeedback?.notificationOccurred?.("success")}catch(err){console.error(err);tg?.showAlert?.("Ошибка отправки. Попробуйте ещё раз")}
 };
}
el("content").addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.pick)openProduct(Number(b.dataset.pick));
 else if(b.dataset.fav){const id=Number(b.dataset.fav);favorites.includes(id)?favorites=favorites.filter(x=>x!==id):favorites.push(id);render()}
 else if(b.dataset.remove!==undefined){cart.splice(Number(b.dataset.remove),1);render()}
 else if(b.dataset.inc!==undefined){cart[Number(b.dataset.inc)].quantity++;render()}
 else if(b.dataset.dec!==undefined){cart[Number(b.dataset.dec)].quantity=Math.max(1,cart[Number(b.dataset.dec)].quantity-1);render()}

});
el("chips").addEventListener("click",e=>{const b=e.target.closest("[data-cat]");if(!b)return;cat=b.dataset.cat;document.querySelectorAll(".chip").forEach(x=>x.classList.remove("active"));b.classList.add("active");render()});
document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});
el("searchBtn").onclick=()=>{el("searchbar").classList.toggle("hidden");el("searchInput").focus()};
el("searchInput").oninput=e=>{search=e.target.value;render()};
el("close").onclick=closeModal;el("modal").onclick=e=>{if(e.target.id==="modal")closeModal()};
render();
})();