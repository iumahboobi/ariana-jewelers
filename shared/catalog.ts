export type Category = "necklaces" | "rings" | "bracelets" | "earrings" | "bridal";
export interface Product { id: number; cat: Category; name: [string,string,string]; k: 18 | 22 | 24; g: number; m: number; pos: string }
export interface Catalog { products: Product[]; rate: number; phone: string; sample: boolean }
export const sampleProducts: Product[] =[
{id:1,cat:"necklaces",name:["Heritage Emerald Necklace","د زمرد دودیزه غاړکۍ","گردنبند زمرد سنتی"],k:22,g:18,m:3500,pos:"0% 0%"},
{id:2,cat:"rings",name:["Emerald Grace Ring","د زمرد ګوته","انگشتر زمرد"],k:18,g:4.2,m:2600,pos:"50% 0%"},
{id:3,cat:"bracelets",name:["Zar Gold Bangles","د سرو زرو بنګړي","دستبند طلایی زر"],k:22,g:22,m:4900,pos:"100% 0%"},
{id:4,cat:"earrings",name:["Pearl & Emerald Drops","د مرغلرو غوږوالۍ","گوشواره مروارید و زمرد"],k:18,g:5.5,m:3200,pos:"0% 100%"},
{id:5,cat:"necklaces",name:["Noor Solitaire Pendant","د نور ځنځیر","آویز تک‌نگین نور"],k:18,g:3.8,m:1800,pos:"50% 100%"},
{id:6,cat:"bridal",name:["Royal Ariana Bridal Set","د آریانا د ناوې سیټ","ست عروسی آریانا"],k:22,g:45,m:9500,pos:"100% 100%"}];

export const sampleCatalog: Catalog = {products: sampleProducts, rate: 8000, phone: "93730989820", sample: true};
export function price(product: Product, rate: number): number { return Math.round(rate * product.k / 24 * product.g + product.m); }
