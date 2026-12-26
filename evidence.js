function addEvidence(index,content){
 const box=document.createElement('div')
 box.className='evidence'
 const figures=[
 [['dashboard.png','Splunk dashboard showing eight failed sign-ins and one burst','The 24-hour dashboard counted eight failed sign-ins in total. Six belonged to the burst I tested.']],
 [['initial.png','Nessus initial scan of localhost','Initial scan · 1 high and 8 medium occurrences'],['comparison.png','Nessus findings on the repeat local scan','Repeat scan · 1 high and 6 medium occurrences']]
 ]
 if(index===2){
 box.innerHTML='<h3>Inside the log parser</h3><pre><code>if count &gt;= alert_threshold:\n    alert = f"ALERT: {ip_address} had {count} failed login attempts"\n    print(alert)\n    report.write(alert + "\\n")</code></pre><p>The threshold is three. The parser totals failures for each IP before writing a single alert for each address that meets the threshold.</p>'
 }else if(index===3){
 box.innerHTML='<h3>Test results</h3><pre><code>python -m unittest -v\nRan 21 tests in 0.003s\n\nOK</code></pre><p>Four manual checks also passed: hexadecimal matching, bcrypt structure matching, rejection of malformed input and interactive mode.</p>'
 }else if(figures[index]){
 box.innerHTML='<h3>Lab screenshots</h3>'
 for(const [src,alt,caption] of figures[index]){
 const fig=document.createElement('figure')
 fig.innerHTML='<a href="'+src+'" target="_blank" rel="noopener"><img src="'+src+'" alt="'+alt+'"><span>Full size ↗</span></a><figcaption>'+caption+'</figcaption>'
 box.append(fig)
 }
 }
 if(box.childElementCount)content.querySelectorAll('h3')[4].before(box)
}
