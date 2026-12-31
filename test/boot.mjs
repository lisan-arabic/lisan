import {open} from '/home/claude/p18/test/lib.mjs';
const t=Date.now();const {b,p,er}=await open(process.argv[2],'{"gq":3}');console.log('boot',Date.now()-t,er);await b.close();
