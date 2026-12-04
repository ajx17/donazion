export class DonationCenter {
    donationCenterId: number
    name: string
    streetAddress: string
    latitude?: number
    longitude?: number

    constructor(id: number, name: string, streetAddress: string) {
        this.donationCenterId = id
        this.name = name
        this.streetAddress = streetAddress
    }
}

export class Model {
    
    centers : DonationCenter[]
 
    constructor() 
    {
        this.centers = []
    }

}