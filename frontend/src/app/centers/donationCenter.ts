export class DonationCenter {
  centerName: string
  itemCount: number
  inventoryValue: number

  constructor(s:string, n:number, n1:number) {
    this.centerName = s
    this.itemCount = n
    this.inventoryValue = n1
  }
}

export class Model {
    
    centers : DonationCenter[]
 
    constructor() 
    {
        this.centers = []


    }

}