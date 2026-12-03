export class boxItem {
    category: string
    item: string
    price: number

    constructor(category: string, item: string, price: number) {
        this.category = category
        this.item = item 
        this.price = price
    }
}

export class Model {
    boxItems : boxItem[]

    constructor() {
        this.boxItems = []
    }
}