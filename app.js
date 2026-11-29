(() => {
"use strict";
document.addEventListener("DOMContentLoaded", () => {
  const products = [
    {id:1,name:"Базовый гардероб",category:"style",label:"ОДЕЖДА",desc:"Повседневные вещи и актуальные силуэты.",symbol:"◒"},
    {id:2,name:"Аксессуары на каждый день",category:"accessories",label:"АКСЕССУАРЫ",desc:"Детали, которые завершают образ.",symbol:"◇"},
    {id:3,name:"Детали интерьера",category:"home",label:"ДЛЯ ДОМА",desc:"Лаконичные предметы для вашего пространства.",symbol:"⌂"},
    {id:4,name:"Обувь и кроссовки",category:"style",label:"ОДЕЖДА",desc:"Модели на каждый день и для особых случаев.",symbol:"⌁"},
    {id:5,name:"Сумки и украшения",category:"accessories",label:"АКСЕССУАРЫ",desc:"Подборка выразительных акцентов.",symbol:"♧"},
    {id:6,name:"Организация пространства",category:"home",label:"ДЛЯ ДОМА",desc:"Практичные находки для дома.",symbol:"▱"}
  ];
  const grid=document.getElementById("product-grid"), modal=document.getElementById("modal"), form=document.getElementById("order-form");
  if(!grid||!modal||!form){console.error("FLOWLAE: required page elements missing");return;}
  function render(filter="all"){
    grid.innerHTML=products.filter(p=>filter==="all"||p.category===filter).map(p=>'<article class="product-card"><div class="product-visual"><span class="product-label">'+p.label+'</span><span class="shape">'+p.symbol+'</span></div><div class="product-info"><small>FLOWLAE SELECTION / 0'+p.id+'</small><h3>'+p.name+'</h3><p>'+p.desc+'</p><div class="product-bottom"><b>По запросу</b><button type="button" data-product="'+p.name+'">Оставить заявку ↗</button></div></div></article>').join("");
  }
  function openModal(name){
    document.getElementById("modal-product").textContent=name?"Товар: "+name+". Оставьте контакты, чтобы обсудить заказ.":"Расскажите, что хотите заказать.";
    modal.classList.add("open");modal.setAttribute("aria-hidden","false");
  }
  function closeModal(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");}
  render();
  grid.addEventListener("click",e=>{const btn=e.target.closest("[data-product]");if(btn)openModal(btn.dataset.product);});
  document.querySelectorAll(".filter").forEach(btn=>btn.addEventListener("click",()=>{document.querySelector(".filter.active")?.classList.remove("active");btn.classList.add("active");render(btn.dataset.filter||"all");}));
  document.querySelector(".modal-close")?.addEventListener("click",closeModal);
  modal.addEventListener("click",e=>{if(e.target===modal)closeModal();});
  document.querySelector(".menu-toggle")?.addEventListener("click",()=>document.querySelector("header nav")?.classList.toggle("open"));
  document.querySelectorAll("header nav a").forEach(a=>a.addEventListener("click",()=>document.querySelector("header nav")?.classList.remove("open")));
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    const values=new FormData(form),name=String(values.get("name")||"").trim(),contact=String(values.get("contact")||"").trim(),comment=String(values.get("comment")||"").trim(),product=document.getElementById("modal-product").textContent;
    if(!name||!contact){alert("Заполните имя и контакт.");return;}
    const btn=form.querySelector('button[type="submit"]');if(btn){btn.disabled=true;btn.textContent="Отправляем…";}
    try{
      const res=await fetch("https://flowlae.onrender.com/api/public-request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,contact,product,comment})});
      const data=await res.json();if(!res.ok||!data.ok)throw new Error(data.detail||"Ошибка сервера");
      form.reset();closeModal();alert("Заявка отправлена! Номер: #"+data.order_id);
    }catch(err){alert("Сервер пока не принял заявку. "+(err.message||"")+"\nМожно написать менеджеру в Telegram.");}
    finally{if(btn){btn.disabled=false;btn.textContent="Отправить заявку ↗";}}
  });
});
})();