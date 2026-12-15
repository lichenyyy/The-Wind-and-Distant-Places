#pragma once
#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "ValleyBuilder.generated.h"

class ALandscape;
class UMaterialExpression;
class UMaterialInterface;

// Kept out of the game module. Python only invokes this during level authoring.
UCLASS()
class WINDVALLEYEDITOR_API UValleyBuilder final : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()
public:
    UFUNCTION(BlueprintCallable, Category="Blossoms")
    static bool ConnectWind(UMaterialExpression* Node);

    UFUNCTION(BlueprintCallable, Category="Blossoms")
    static ALandscape* BuildTerrain(UMaterialInterface* Ground);
};
