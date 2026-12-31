// Keep one independent checkpoint per chapter in IndexedDB. The synchronous
// save still works when a private browser or file origin disallows IndexedDB.
(()=>{
  const list=DA('chapterSaves'),restore=DA('loadChapter'),panel=DA('history');
  let db;
  function backup(save){
    if(!db||save?.m==null)return;
    try{
      const tx=db.transaction('chapters','readwrite');
      tx.objectStore('chapters').put({chapter:save.m,save,at:Date.now()});
    }catch{}
  }
  const saveNow=Xc;
  Xc=()=>{saveNow();backup(P.save)};
  try{
    const open=indexedDB.open('gondeshwar-sinnar',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('chapters',{keyPath:'chapter'});
    open.onsuccess=()=>{
      db=open.result;
      db.onversionchange=()=>db.close();
      backup(P.save);
      DA('savedGames').hidden=false
    }
  }catch{}
  DA('savedGames').onclick=()=>{
    const read=db.transaction('chapters').objectStore('chapters').getAll();
    read.onsuccess=()=>{
      const saves=read.result.filter(r=>va[r.chapter]?.stages[r.save.s]).sort((a,b)=>b.at-a.at);
      list.replaceChildren();
      for(const {chapter,save,at} of saves){
        const title=St(...va[chapter].title);
        list.add(new Option(va[chapter].id+' · '+title+' · '+(save.s+1)+' · '+new Date(at).toLocaleDateString(ze.lang)));
      }
      if(!saves.length)list.add(new Option(St('अजून नोंद नाही','No saves yet','अभी कोई पड़ाव नहीं है')));
      restore.disabled=!saves.length;
      restore.onclick=e=>{
        e.preventDefault();
        const row=saves[list.selectedIndex];
        if(!row)return;
        panel.close();P.save=structuredClone(row.save);Xc();DA('continue').click()
      };
      panel.showModal()
    }
  }
})();
