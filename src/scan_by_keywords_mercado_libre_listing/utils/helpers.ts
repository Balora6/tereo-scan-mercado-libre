export const buildTotalPagesBody = async (mainUrl: string, keyword: string) => {
  return {
    "url": `${mainUrl}/${keyword}`,
    "source": "universal",
    "parse": true,
    "parsing_instructions": {
      "total_results": {
        "_fns": [
          {
            "_fn": "xpath",
            "_args": [
              "translate(normalize-space(//span[contains(@class, 'ui-search-search-result__quantity-results')]), ' resultados', '')",
            ],
          },
        ],
      },
    },
    "render": "html",
    "geo_location": "Mexico",
    "user_agent_type": "desktop",
    "context": [
      {
        "key": "accept_language",
        "value": "es-MX,es;q=0.9,en;q=0.8",
      },
    ],
  };
};

export const buildListingLinksBody = async (pageUrl: string) => {
  return {
    "url": pageUrl,
    "source": "universal_ecommerce",
    "parse": true,
    "parsing_instructions": {
      "products": {
        "_fns": [
          {
            "_fn": "css",
            "_args": [
              "body",
            ],
          },
        ],
        "_items": {
          "link": {
            "_fns": [
              {
                "_fn": "xpath",
                "_args": [
                  ".//a[contains(@class, 'poly-component__title')]/@href",
                ],
              },
            ],
          },
        },
      },
    },
    "render": "html",
    "geo_location": "Mexico",
    "user_agent_type": "desktop",
    "context": [
      {
        "key": "accept_language",
        "value": "es-MX,es;q=0.9,en;q=0.8",
      },
    ],
  };
};
export const buildSingleListingBody = async (url: string) => {
  return {
    "url": url,
    "source": "universal",
    "parse": true,
    "parsing_instructions": {
        "product": {
            "_fns": [
                {
                    "_fn": "css",
                    "_args": [
                        "body"
                    ]
                }
            ],
            "_items": {
                "listingTitle": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                ".//h1[contains(@class,'ui-pdp-title')]//text()"
                            ]
                        }
                    ]
                },
                "price": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                "(.//div[contains(@class,'ui-pdp-price__second-line')]//span[contains(@class,'andes-money-amount__fraction')]/text())[1]"
                            ]
                        }
                    ]
                },
                "currency": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                "(.//div[contains(@class,'ui-pdp-price__second-line')]//span[contains(@class,'andes-money-amount__currency-symbol')]/text())[1]"
                            ]
                        }
                    ]
                },
                "item_condition_json": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                "//script[@id='__PRELOADED_STATE__']/text()"
                            ]
                        }
                    ]
                },
                "data_from_json": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                ".//script[@type='application/ld+json']//text()"
                            ]
                        }
                    ]
                },
                "allImages": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                "//figure[@class='ui-pdp-gallery__figure']/img/@data-zoom",
                                "//button[contains(@class,'ui-pdp-thumbnail__picture')]/img/@srcset"
                            ]
                        }
                    ]
                },
                "sellerUrl": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                ".//div[contains(@class,'ui-seller-data-footer__container')]//a[contains(@class,'andes-button')]/@href",
                                ".//div[contains(@class,'ui-box-component') and contains(@class,'ui-box-component-pdp__visible--desktop')]//a[contains(@class,'ui-pdp-media__action')]/@href"
                            ]
                        }
                    ]
                },
                "sellerId": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                "substring-before(substring-after(//a[contains(@href,'seller_id=')]/@href, 'seller_id='), '&')"
                            ]
                        }
                    ]
                },
                "officialStoreId": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                "substring-before(substring-after(//a[contains(@href,'official_store_id=')]/@href, 'official_store_id='), '&')"
                            ]
                        }
                    ]
                },
                "unitsAvailable": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                "translate(.//span[contains(@class,'ui-pdp-buybox__quantity__available')]/text(), '()+disponables ', '')"
                            ]
                        }
                    ]
                },
                "sellerPhotoUrl": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                "//div[contains(@class,'ui-seller-data__logo-image')]//img/@src"
                            ]
                        }
                    ]
                },
                "sellerName": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                "(//button[contains(@class,'ui-pdp-seller__link-trigger-button')]//span)[2]/text()"
                            ]
                        }
                    ]
                },
                "description": {
                    "_fns": [
                        {
                            "_fn": "xpath",
                            "_args": [
                                "//p[contains(@class,'ui-pdp-description__content')]/text()"
                            ]
                        }
                    ]
                }
            }
        }
    },
    "render": "html",
    "user_agent_type": "desktop",
    "context": [
        {
            "key": "accept_language",
            "value": "es-MX,es;q=0.9,en;q=0.8"
        }
    ]
  };
};