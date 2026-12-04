export class boxItem {
    category: string
    item: string
    price: number
    itemId: number

    constructor(category: string, item: string, price: number, itemId: number) {
        this.category = category
        this.item = item
        this.price = price
        this.itemId = itemId
    }
}

export class Model {
    boxItems : boxItem[]

    constructor() {
        this.boxItems = []
    }
}