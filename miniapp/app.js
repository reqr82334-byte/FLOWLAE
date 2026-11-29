(() => {
"use strict";
const tg=window.Telegram?.WebApp;
tg?.ready(); tg?.expand();
const products=window.FLOWLAE_PRODUCTS||[];
const $=id=>document.getElementById(id);
let page="catalog", category="all", query="";
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}};
let cart=read("flowlae_cart",[]), fav=read("flowlae_favorites",[]);
const save=()=>{try{localStorage.setItem("flowlae_cart",JSON.stringify(cart));localStorage.setItem("flowlae_favorites",JSON.stringify(fav))}catch{}};
const safe=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const money=n=>Number(n||0).toLocaleString("ru-RU")+" ₽";
const count=()=>cart.reduce((a,x)=>a+Number(x.quantity||1),0);
const total=()=>cart.reduce((a,x)=>a+Number(x.price||0)*Number(x.quantity||1),0);
const sizes=p=>p.cat==="clothes"?["S","M","L","XL","2XL"]:p.cat==="shoes"?Array.from({length:11},(_,i)=>String(36+i)):(p.sizes||["Уточнить"]);
function close(){ $("modal").classList.add("hidden");}
function render(){
 $("cartCount").textContent=count()||"";
 document.querySelector(".intro").classList.toggle("hidden",["cart","profile","bonuses"].includes(page));
 $("chips").classList.toggle("hidden",!["catalog","favorites"].includes(page));
 if(page==="catalog"||page==="favorites"){
  const list=products.filter(p=>(category==="all"||p.cat===category)&&String(p.title||"").toLowerCase().includes(query.toLowerCase())&&(page!=="favorites"||fav.includes(p.id)));
  $("content").innerHTML=list.length?'<div class="grid">'+list.map(p=>'<article class="card"><div class="visual">'+(p.image?'<img class="product-photo" src="'+safe(p.image)+'" alt="'+safe(p.title)+'">':'<span class="symbol">'+safe(p.symbol||"◈")+'</span>')+'<button class="heart" data-fav="'+p.id+'">'+(fav.includes(p.id)?"♥":"♡")+'</button></div><div class="info"><h3>'+safe(p.title)+'</h3><p>'+safe(sizes(p).join(" · "))+'</p><div class="price">'+money(p.price)+'</div><button class="pick" data-pick="'+p.id+'">Выбрать</button></div></article>').join("")+'</div>':'<div class="empty">Здесь пока пусто</div>';
 }else if(page==="cart"){
  $("content").innerHTML=cart.length?'<div class="profilebox"><h2>Корзина</h2>'+cart.map((x,i)=>'<div class="cartline"><p><b>'+safe(x.title)+'</b><br>'+safe(x.size)+' · '+money(x.price)+' × '+x.quantity+'</p><div><button data-dec="'+i+'">−</button><button data-inc="'+i+'">+</button><button data-remove="'+i+'">×</button></div></div>').join("")+'<h3>Итого: '+money(total())+'</h3><button class="action" data-checkout>Оформить заказ</button></div>':'<div class="empty">Корзина пока пустая</div>';
 }else if(page==="profile"){
  const u=tg?.initDataUnsafe?.user;$("content").innerHTML='<div class="profilebox"><h2>Профиль</h2><p>'+safe(u?.first_name||"Покупатель")+'</p></div>';
 }else $("content").innerHTML='<div class="profilebox"><h2>Бонусы FLOWLAE</h2><p>Бонусная программа</p><h3>0 баллов</h3></div>';
 document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.tab===page));save();
}
function product(id){
 const p=products.find(x=>x.id===id);if(!p)return;let opts=sizes(p),chosen=opts[0];
 $("modalContent").innerHTML='<h2>'+safe(p.title)+'</h2><p>'+money(p.price)+'</p><p>Выберите размер / вариант</p><div class="option">'+opts.map((s,i)=>'<button data-size="'+i+'" class="'+(i===0?"selected":"")+'">'+safe(s)+'</button>').join("")+'</div><button class="action" id="add">Добавить в корзину</button>';
 document.querySelectorAll("[data-size]").forEach(b=>b.onclick=()=>{chosen=opts[Number(b.dataset.size)];document.querySelectorAll("[data-size]").forEach(x=>x.classList.remove("selected"));b.classList.add("selected")});
 $("add").onclick=()=>{const found=cart.find(x=>x.id===p.id&&x.size===chosen);if(found)found.quantity++;else cart.push({...p,size:chosen,quantity:1});save();close();render()};
 $("modal").classList.remove("hidden");
}
function checkout(){
 if(!cart.length)return;
 const clothes=cart.some(x=>x.cat==="clothes"),shoes=cart.some(x=>x.cat==="shoes");
 $("modalContent").innerHTML='<h2>Оформление заявки</h2><input class="field" id="name" placeholder="Ваше имя"><input class="field" id="contact" placeholder="Telegram или телефон">'+(clothes?'<p>Для одежды</p><input class="field" id="height" type="number" placeholder="Рост, см"><input class="field" id="weight" type="number" placeholder="Вес, кг">':'')+(shoes?'<p>Для обуви</p><input class="field" id="insole" type="number" step="0.1" placeholder="Длина стельки, см">':'')+'<input class="field" id="address" placeholder="Адрес доставки (необязательно)"><textarea class="field" id="note" placeholder="Комментарий"></textarea><button class="action" id="send">Отправить заявку</button>';
 $("modal").classList.remove("hidden");
 $("send").onclick=()=>{const name=$("name").value.trim(),contact=$("contact").value.trim(),height=$("height")?.value||"",weight=$("weight")?.value||"",insole=$("insole")?.value||"";
 if(!name||contact.length<3){tg?.showAlert?.("Укажите имя и контакт");return}if(clothes&&(!height||!weight)){tg?.showAlert?.("Укажите рост и вес");return}if(shoes&&!insole){tg?.showAlert?.("Укажите длину стельки");return}const payload={type:"order_request",name,contact,address:$("address").value,note:$("note").value,height,weight,insole,cart,total:total()};
 const cartText=cart.map(x=>x.title+" — "+x.size+" × "+x.quantity+" ("+money(Number(x.price||0)*Number(x.quantity||1))+")").join("\\n");
 const details=[cartText,"Итого: "+money(total()),height?"Рост: "+height+" см":"",weight?"Вес: "+weight+" кг":"",insole?"Длина стельки: "+insole+" см":"",$("address").value?"Адрес: "+$("address").value:"",$("note").value?"Комментарий: "+$("note").value:""].filter(Boolean).join("\\n");
 if(tg?.sendData&&tg.initData){try{tg.sendData(JSON.stringify(payload));cart=[];save();render();close()}catch(e){tg.showAlert?.("Не удалось отправить заказ")}}
 else {const btn=$("send");btn.disabled=true;btn.textContent="Отправляем…";fetch("https://flowlae.onrender.com/api/public-request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,contact,product:"Заявка из Mini App: "+cart.map(x=>x.title).join(", "),comment:details})}).then(async res=>{const data=await res.json();if(!res.ok||!data.ok)throw new Error(data.detail||"Ошибка сервера");cart=[];save();render();close();alert("Заявка отправлена! Номер: #"+data.order_id)}).catch(err=>alert("Не удалось отправить заявку. "+(err.message||"Попробуйте позже."))).finally(()=>{btn.disabled=false;btn.textContent="Отправить заявку"})}};
}
window.FLOWLAE_CHECKOUT=checkout;
$("content").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.pick)product(Number(b.dataset.pick));else if(b.dataset.fav){const id=Number(b.dataset.fav);fav=fav.includes(id)?fav.filter(x=>x!==id):fav.concat(id);render()}else if(b.dataset.remove!==undefined){cart.splice(Number(b.dataset.remove),1);render()}else if(b.dataset.inc!==undefined){cart[Number(b.dataset.inc)].quantity++;render()}else if(b.dataset.dec!==undefined){cart[Number(b.dataset.dec)].quantity=Math.max(1,cart[Number(b.dataset.dec)].quantity-1);render()}else if(b.dataset.checkout!==undefined)checkout();});
$("chips").addEventListener("click",e=>{const b=e.target.closest("[data-cat]");if(b){category=b.dataset.cat;document.querySelectorAll(".chip").forEach(x=>x.classList.remove("active"));b.classList.add("active");render()}});
document.querySelectorAll(".nav").forEach(b=>b.onclick=()=>{page=b.dataset.tab;render()});
$("searchBtn").onclick=()=>{$("searchbar").classList.toggle("hidden");$("searchInput").focus()};
$("searchInput").oninput=e=>{query=e.target.value;render()};
$("close").onclick=close;$("modal").onclick=e=>{if(e.target.id==="modal")close()};
render();
})();